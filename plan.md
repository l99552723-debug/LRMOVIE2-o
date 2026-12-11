# LR MOVIE MINE PRO 2.0 — Implementation Plan

## Scope and implementation

Preserve the supplied site's established cinematic design, accessible HTML, responsive CSS, Vanilla JavaScript, supplied artwork and current catalog. The imported site is static-only today; for the requested donation confirmation, add a small Node.js server and Manus-managed MySQL database. Keep the existing manifest and application-owned root service worker for its PWA behavior. The existing catalog contains exactly fifteen titles: the original twelve plus **Ramayana (2026)**, **Dhurandhar: The Revenge (2026)** (IMDb ID `tt39139925` supplied by the user), and **Dhurandhar (2025)**, in that order. Preserve their metadata and supplied local posters. Watch actions remain directed to their existing destinations; do not add or change access based on a Razorpay payment.

Preserve search/filter behavior, movie-details dialog, trailer links, opt-in Pro and watchlist controls, owner-controlled ad-code placeholder, Settings-only PWA install, responsive navigation, SEO/social metadata, sitemap, robots file and local artwork. Keep the visual design and unrelated existing features unchanged. Set one reversible `FREE_CODE_ENABLED` switch to `false` until the user explicitly asks to resume free-code reveal. While disabled, keep `Get` hidden, clear pending free-code timers, and do not reveal or offer the free code. Still accept case-insensitive manual entry of `ABC1` from both access-code entry points and preserve their existing redirects. Keep optional UPI and Razorpay donation controls available and independent. Do not change existing redirect destinations or expiry behavior.

## Razorpay donation confirmation — Test mode only

Add a Razorpay Checkout option to the existing optional-donation amount control, retaining INR and the existing minimum amount of ₹19. A donation is voluntary and separate from code/access: a Razorpay payment must not issue or reveal a code, start or change the existing code timer, or trigger any redirect. Only after the server confirms that the donation is **captured** should the page display a simple thank-you message; a failed, pending, or merely authorized payment must not display success.

Create each Razorpay order on the server with the amount computed in integer paise. Keep the Razorpay Key Secret and Webhook Secret server-side. The server verifies the Checkout HMAC signature and confirms the payment/order/amount/currency and `captured` status. The `/api/razorpay/webhook` handler validates the HMAC against the raw request body, accepts `payment.captured` only for a matching stored INR donation, and records events idempotently by Razorpay event ID. Store only the minimal order/payment status needed in MySQL; do not collect or email donor details in this scope. Use Test credentials only and reject Live-mode keys. Do not publish the site or configure Live payments as part of this request.

## Temporary free-code pause

Keep the existing free-code reveal implementation in place behind `FREE_CODE_ENABLED`, initially set to `false`. In this state, the `Get` button must remain hidden, stale UPI wait timestamps must be cleared, and no UI must reveal or offer `abc1`. However, manually entering `ABC1` (case-insensitively) from either the home access-code form or the featured Watch prompt must remain valid and trigger that entry point's existing redirect. Leave UPI/Razorpay donations intact and separate. Preserve the exact existing redirect targets and all expiry behavior. Re-enable free-code reveal only after the user explicitly asks.

## Google Search Console verification

Insert the complete verification meta tag supplied by the user unchanged inside the homepage `<head>` in `index.html`. Do not alter any other SEO settings, the site design, movie data or posters, or Watch buttons.

## Sitemap and canonical domain

Use the user-provided origin `https://cinemahub-nu74s4bp.manus.space/` for every sitemap URL, the `robots.txt` sitemap pointer, and homepage canonical/social/structured-data URLs. Preserve existing paths and metadata values, remove all references to the old origin, and keep the sitemap valid XML. Derive sitemap pages from `manus-routes.json`; the current public route set contains only `/`, so do not invent separate movie-detail URLs for modal content. Do not alter movie data, posters, Watch Buttons, design or other SEO settings.

Use a Vite-middleware development server and the same Node server for production, so the Preview uses its configured port and published `/api/*` calls reach the server. Keep the Vite `dist` static build while adding a Dockerfile, database-aware health endpoint, and ordered hybrid routing (`/api/*` and health to server, remaining paths to static SPA fallback). Apply the additive SQL migration only when its version is absent from a migration-history table, and record completion only after all statements succeed. Use the injected `DATABASE_URL`; never embed credentials in client code or build output.

## Owner-managed shared Your Link redirect

Offer an owner option without accounts: verify the owner's existing private `CINEMAHUB_OWNER_CODE` only on the server and never ship it to frontend assets. The owner-only editor remains hidden until server verification and stores one validated absolute HTTP/HTTPS destination in the shared MySQL `site_settings` row. Use an additive migration recorded in the existing migration history. Visitors submit `ABC1` to the backend; only a successful code check returns the saved destination to the browser for redirect. Do not expose the destination in the page markup, log it, or fetch/open it. Preserve per-browser legacy link data only as a prefill for the authenticated owner editor.

## Project structure

- `index.html`: existing homepage and donation controls; keep donation confirmation separate from code/access UI behavior.
- `styles.css`: existing cinematic responsive design and interaction states.
- `scripts/movies.js`, `scripts/trailers.js`: existing movie records, posters and official trailer choices.
- `scripts/app.js`: existing catalog plus the reversible free-code switch; keep the redirect target and expiry logic unchanged.
- `scripts/razorpay-donation.js`: isolated Razorpay Checkout interaction and a thank-you state that runs only after captured-payment confirmation.
- `server.js`: API routes, owner-code-protected shared-link update, Razorpay order creation, payment verification, signed webhook and static/Vite serving.
- `migrations/001_donations.sql`, `migrations/002_shared_link.sql`: donation tables and minimal shared setting storage.
- `lib/owner-link-security.js`: HTTP/HTTPS destination validation and timing-safe owner-code comparison.
- `assets/`: supplied brand, PWA artwork, backgrounds and movie posters.
- `service-worker.js`, `manifest.json`: existing PWA behavior; advance cache version when updating cached application code.
- `robots.txt`, `sitemap.xml`, `manus-routes.json`: existing crawl and one-page route documents; API endpoints are not page routes.
- `Dockerfile`: production Node server and static assets.
- `README.md`, `TODO.md`, `plan.md`: setup, outcome criteria and implementation plan.

## Design

- **Design Movement:** cinematic editorial design with a premium film-archive sensibility.
- **Core Principles:** film artwork leads; preserve legibility; use restrained red highlights; keep every interaction direct and touch-friendly.
- **Color Philosophy:** near-black/navy creates a quiet screening-room backdrop, while vivid red signals primary actions and a warm gold remains reserved for Pro status.
- **Layout Paradigm:** editorial hero with layered poster wall and a featured film, followed by a fluid collection shelf and distinct supporting sections.
- **Signature Elements:** masked movie-poster collage; film-file numbering and archival labels; compact red-accented action controls.
- **Interaction Philosophy:** immediate search and combined genre filtering; clear, keyboard-accessible details; Razorpay donation confirmation is explicit and never alters access-code or watch behavior.
- **Animation:** preserve existing smooth, restrained transitions and honor reduced-motion preferences; avoid adding effects that compete with poster art or interrupt control use.
- **Typography System:** retain the existing supplied type system and its strong display-heading/body-copy hierarchy; do not introduce new font dependencies.
- **Brand Essence:** LR MOVIE MINE PRO 2.0 is a browsable shelf of film stories with verified trailer choices for movie-night explorers; curious, cinematic, considered.
- **Brand Voice:** vivid and concise, never generic. Existing examples: “Find the story that stays with you.” and “Fifteen distinct worlds, all in one place.”
- **Wordmark & Logo:** retain the supplied LR geometric hexagonal monogram and uppercase wordmark.
- **Signature Brand Color:** the site's vivid cinematic red, used for primary calls to action and small navigation/status accents.
