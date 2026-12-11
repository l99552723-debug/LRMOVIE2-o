import { createServer as createHttpServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mysql from 'mysql2/promise';
import {
  isRazorpayTestKeyId,
  verifyCheckoutSignature,
  verifyWebhookSignature
} from './lib/razorpay-security.js';
import { normalizeHttpUrl, timingSafeStringEqual } from './lib/owner-link-security.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const isProduction = process.env.NODE_ENV === 'production';
const app = express();
const httpServer = createHttpServer(app);
let databasePool = null;
let schemaPromise = null;
let viteServer = null;

class ApiError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

function getDatabasePool() {
  if (!process.env.DATABASE_URL) throw new ApiError(503, 'database_unavailable');
  if (!databasePool) databasePool = mysql.createPool(process.env.DATABASE_URL);
  return databasePool;
}

async function ensureDonationSchema() {
  const pool = getDatabasePool();
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await pool.query(`CREATE TABLE IF NOT EXISTS cinemahub_schema_migrations (
        version VARCHAR(64) NOT NULL PRIMARY KEY,
        applied_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      const migrations = [
        { version: '001_donations', file: 'migrations/001_donations.sql' },
        { version: '002_shared_link', file: 'migrations/002_shared_link.sql' }
      ];
      for (const migration of migrations) {
        const [appliedRows] = await pool.execute(
          'SELECT version FROM cinemahub_schema_migrations WHERE version = ? LIMIT 1',
          [migration.version]
        );
        if (appliedRows.length > 0) continue;

        const source = await readFile(path.join(ROOT, migration.file), 'utf8');
        const statements = source.split(';').map((statement) => statement.trim()).filter(Boolean);
        for (const statement of statements) await pool.query(statement);
        await pool.execute(
          'INSERT IGNORE INTO cinemahub_schema_migrations (version) VALUES (?)',
          [migration.version]
        );
      }
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

function getTestCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  if (!isRazorpayTestKeyId(keyId) || !keySecret) throw new ApiError(503, 'test_credentials_not_configured');
  return { keyId, keySecret };
}

function getWebhookSecret() {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  if (!secret) throw new ApiError(503, 'test_webhook_secret_not_configured');
  return secret;
}

async function razorpayRequest(endpoint, { method = 'GET', body } = {}) {
  const { keyId, keySecret } = getTestCredentials();
  const authorization = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
  let response;
  try {
    response = await fetch(`https://api.razorpay.com/v1${endpoint}`, {
      method,
      headers: {
        Authorization: `Basic ${authorization}`,
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(12000)
    });
  } catch {
    throw new ApiError(502, 'razorpay_unavailable');
  }

  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    console.warn('Razorpay API request failed:', response.status);
    throw new ApiError(502, 'razorpay_unavailable');
  }
  return result;
}

async function findDonation(orderId) {
  await ensureDonationSchema();
  const [rows] = await getDatabasePool().execute(
    'SELECT order_id, amount_paise, currency, status, payment_id FROM donations WHERE order_id = ? LIMIT 1',
    [orderId]
  );
  return rows[0] || null;
}

async function recordCapturedDonation(orderId, paymentId, eventInfo = null) {
  await ensureDonationSchema();
  const connection = await getDatabasePool().getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT order_id, amount_paise, currency, status, payment_id FROM donations WHERE order_id = ? FOR UPDATE',
      [orderId]
    );
    const donation = rows[0];
    if (!donation) throw new ApiError(404, 'donation_order_not_found');
    if (donation.currency !== 'INR') throw new ApiError(400, 'donation_currency_mismatch');
    if (donation.status === 'captured' && donation.payment_id && donation.payment_id !== paymentId) {
      throw new ApiError(409, 'donation_payment_mismatch');
    }

    if (eventInfo) {
      const [insertResult] = await connection.execute(
        'INSERT IGNORE INTO razorpay_webhook_events (event_id, event_type, order_id) VALUES (?, ?, ?)',
        [eventInfo.eventId, eventInfo.eventType, orderId]
      );
      if (insertResult.affectedRows === 0) {
        await connection.commit();
        return { duplicate: true };
      }
    }

    await connection.execute(
      `UPDATE donations
       SET status = 'captured', payment_id = ?, captured_at = COALESCE(captured_at, CURRENT_TIMESTAMP(3))
       WHERE order_id = ?`,
      [paymentId, orderId]
    );
    await connection.commit();
    return { duplicate: false };
  } catch (error) {
    await connection.rollback().catch(() => {});
    throw error;
  } finally {
    connection.release();
  }
}

function asyncRoute(handler) {
  return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}

function setNoStore(response) {
  response.setHeader('Cache-Control', 'no-store');
}

app.get('/health', asyncRoute(async (_request, response) => {
  setNoStore(response);
  await ensureDonationSchema();
  await getDatabasePool().query('SELECT 1');
  return response.status(200).json({ ok: true });
}));

// Webhooks must be verified over the exact raw bytes, before JSON parsing.
app.post('/api/razorpay/webhook', express.raw({ type: 'application/json', limit: '1mb' }), asyncRoute(async (request, response) => {
  setNoStore(response);
  const signature = request.get('x-razorpay-signature') || '';
  const eventId = request.get('x-razorpay-event-id') || '';
  let webhookSecret;
  try {
    webhookSecret = getWebhookSecret();
  } catch (error) {
    return response.status(error.status).json({ error: error.code });
  }
  if (!Buffer.isBuffer(request.body) || !verifyWebhookSignature(webhookSecret, request.body, signature)) {
    return response.status(400).json({ error: 'invalid_webhook_signature' });
  }

  let event;
  try {
    event = JSON.parse(request.body.toString('utf8'));
  } catch {
    return response.status(400).json({ error: 'invalid_webhook_payload' });
  }
  if (event?.event !== 'payment.captured') return response.status(200).json({ ok: true, ignored: true });
  if (!/^evt_[A-Za-z0-9]+$/.test(eventId)) return response.status(400).json({ error: 'invalid_event_id' });

  const payment = event?.payload?.payment?.entity;
  const orderId = payment?.order_id;
  const paymentId = payment?.id;
  if (!/^order_[A-Za-z0-9]+$/.test(orderId || '') || !/^pay_[A-Za-z0-9]+$/.test(paymentId || '') || payment?.status !== 'captured') {
    return response.status(400).json({ error: 'invalid_captured_payment' });
  }

  const donation = await findDonation(orderId);
  if (!donation) return response.status(404).json({ error: 'donation_order_not_found' });
  if (donation.currency !== 'INR' || payment.currency !== 'INR' || Number(payment.amount) !== Number(donation.amount_paise)) {
    return response.status(400).json({ error: 'donation_amount_mismatch' });
  }

  const result = await recordCapturedDonation(orderId, paymentId, {
    eventId,
    eventType: event.event
  });
  return response.status(200).json({ ok: true, duplicate: result.duplicate });
}));

app.use(express.json({ limit: '16kb', strict: true }));
app.use('/api', (_request, response, next) => {
  setNoStore(response);
  next();
});

function ownerCodeIsConfigured() {
  const ownerCode = process.env.CINEMAHUB_OWNER_CODE || '';
  return Boolean(ownerCode);
}

function ownerCodeMatches(request) {
  return timingSafeStringEqual(
    request.get('x-cinemahub-owner-code') || '',
    process.env.CINEMAHUB_OWNER_CODE || ''
  );
}

app.post('/api/links/owner-check', asyncRoute(async (request, response) => {
  if (!ownerCodeIsConfigured()) throw new ApiError(503, 'owner_code_not_configured');
  if (!ownerCodeMatches(request)) throw new ApiError(403, 'owner_code_invalid');
  return response.status(200).json({ ok: true });
}));

app.post('/api/links/redirect', asyncRoute(async (request, response) => {
  if (String(request.body?.code || '').trim().toUpperCase() !== 'ABC1') {
    throw new ApiError(403, 'access_code_invalid');
  }
  await ensureDonationSchema();
  const [rows] = await getDatabasePool().execute(
    'SELECT setting_value FROM site_settings WHERE setting_key = ? LIMIT 1',
    ['your_link']
  );
  return response.status(200).json({ url: rows[0]?.setting_value || null });
}));

app.put('/api/links/shared', asyncRoute(async (request, response) => {
  if (!ownerCodeIsConfigured()) throw new ApiError(503, 'owner_code_not_configured');
  if (!ownerCodeMatches(request)) throw new ApiError(403, 'owner_code_invalid');
  const url = normalizeHttpUrl(request.body?.url);
  if (!url) throw new ApiError(400, 'link_url_invalid');

  await ensureDonationSchema();
  await getDatabasePool().execute(
    `INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    ['your_link', url]
  );
  return response.status(200).json({ ok: true });
}));

app.post('/api/donations/orders', asyncRoute(async (request, response) => {
  const amountRupees = request.body?.amountRupees;
  if (!Number.isSafeInteger(amountRupees) || amountRupees < 19 || !Number.isSafeInteger(amountRupees * 100)) {
    throw new ApiError(400, 'donation_amount_invalid');
  }

  getTestCredentials();
  await ensureDonationSchema();
  const amountPaise = amountRupees * 100;
  const receipt = `don_${cryptoRandomId()}`;
  const order = await razorpayRequest('/orders', {
    method: 'POST',
    body: {
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes: { purpose: 'voluntary_donation', mode: 'test' }
    }
  });

  if (!/^order_[A-Za-z0-9]+$/.test(order?.id || '') || Number(order.amount) !== amountPaise || order.currency !== 'INR' || order.status !== 'created') {
    throw new ApiError(502, 'invalid_razorpay_order_response');
  }

  await getDatabasePool().execute(
    'INSERT INTO donations (order_id, amount_paise, currency, status) VALUES (?, ?, ?, ?)',
    [order.id, amountPaise, 'INR', 'created']
  );
  const { keyId } = getTestCredentials();
  return response.status(201).json({
    orderId: order.id,
    keyId,
    amount: amountPaise,
    currency: 'INR',
    name: 'LR MOVIE MINE PRO 2.0',
    description: 'Voluntary donation'
  });
}));

app.post('/api/donations/verify', asyncRoute(async (request, response) => {
  const orderId = request.body?.razorpay_order_id;
  const paymentId = request.body?.razorpay_payment_id;
  const signature = request.body?.razorpay_signature;
  if (!/^order_[A-Za-z0-9]+$/.test(orderId || '') || !/^pay_[A-Za-z0-9]+$/.test(paymentId || '') || typeof signature !== 'string') {
    throw new ApiError(400, 'payment_response_invalid');
  }

  const { keySecret } = getTestCredentials();
  if (!verifyCheckoutSignature(keySecret, orderId, paymentId, signature)) {
    throw new ApiError(400, 'payment_signature_invalid');
  }

  const donation = await findDonation(orderId);
  if (!donation) throw new ApiError(404, 'donation_order_not_found');
  const payment = await razorpayRequest(`/payments/${encodeURIComponent(paymentId)}`);
  if (payment?.order_id !== orderId || Number(payment?.amount) !== Number(donation.amount_paise) || payment?.currency !== 'INR') {
    throw new ApiError(400, 'donation_payment_mismatch');
  }
  if (payment.status !== 'captured') return response.status(202).json({ status: 'pending' });

  await recordCapturedDonation(orderId, paymentId);
  return response.status(200).json({ status: 'captured' });
}));

app.get('/api/donations/:orderId/status', asyncRoute(async (request, response) => {
  const orderId = request.params.orderId;
  if (!/^order_[A-Za-z0-9]+$/.test(orderId || '')) throw new ApiError(400, 'donation_order_invalid');
  const donation = await findDonation(orderId);
  if (!donation) throw new ApiError(404, 'donation_order_not_found');
  return response.status(200).json({ status: donation.status === 'captured' ? 'captured' : 'pending' });
}));

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'not_found' });
});

function cryptoRandomId() {
  return globalThis.crypto.randomUUID().replaceAll('-', '');
}

async function attachFrontend() {
  if (isProduction) {
    const dist = path.join(ROOT, 'dist');
    app.use(express.static(dist, { index: false, maxAge: 0 }));
    app.use((request, response, next) => {
      if (request.method !== 'GET' || !request.accepts('html') || request.path.startsWith('/api/')) return next();
      return response.sendFile(path.join(dist, 'index.html'), (error) => error && next(error));
    });
    return;
  }

  const { createServer: createViteServer } = await import('vite');
  viteServer = await createViteServer({
    configFile: path.join(ROOT, 'vite.config.js'),
    server: { middlewareMode: true, hmr: { server: httpServer } },
    appType: 'spa'
  });
  app.use(viteServer.middlewares);
  httpServer.on('close', () => viteServer?.close());
}

function installFallthroughHandlers() {
  app.use((request, response) => {
    if (request.path.startsWith('/api/')) return response.status(404).json({ error: 'not_found' });
    return response.status(404).type('text').send('Not found');
  });

  app.use((error, _request, response, next) => {
    if (response.headersSent) return next(error);
    const status = Number.isInteger(error?.status) ? error.status : 500;
    const code = typeof error?.code === 'string' && error instanceof ApiError
      ? error.code
      : (error?.type === 'entity.too.large' ? 'request_too_large' : 'internal_error');
    if (status >= 500) console.error('Request failed:', error?.code || error?.name || 'internal_error');
    return response.status(status).json({ error: code });
  });
}

async function start() {
  try {
    if (process.env.DATABASE_URL) {
      await ensureDonationSchema();
      console.log('Donation database schema ready.');
    } else {
      console.warn('Donation database is not configured.');
    }
  } catch (error) {
    console.error('Donation database schema unavailable:', error?.code || 'database_error');
  }

  await attachFrontend();
  installFallthroughHandlers();
  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(Number.isInteger(PORT) && PORT >= 1024 ? PORT : 3000, '0.0.0.0', resolve);
  });
  console.log(`CineMahub server listening on port ${Number.isInteger(PORT) && PORT >= 1024 ? PORT : 3000}.`);
}

async function shutdown() {
  httpServer.close();
  await viteServer?.close().catch(() => {});
  await databasePool?.end().catch(() => {});
}

process.once('SIGINT', () => { void shutdown(); });
process.once('SIGTERM', () => { void shutdown(); });

start().catch((error) => {
  console.error('Server startup failed:', error?.code || error?.name || 'startup_error');
  process.exitCode = 1;
});
