const CACHE_NAME = "lrmmovie-pro-shell-v14";
const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/styles.css",
  "/scripts/movies.js",
  "/scripts/trailers.js",
  "/scripts/settings.js?v=owner-code-session-5",
  "/scripts/app.js?v=free-code-paused-2",
  "/scripts/razorpay-donation.js?v=rzp-donation-1",
  "/scripts/pwa-install.js?v=sw-update-7",
  "/manifest.json",
  "/assets/brand-mark.svg",
  "/assets/brand/lr-movie-mine.png",
  "/assets/pwa/icon-192.png",
  "/assets/pwa/icon-512.png",
  "/assets/pwa/apple-touch-icon.png",
  "/assets/posters/dhurandhar-the-revenge-2026.jpg",
  "/assets/posters/ramayana-2026.jpg",
  "/assets/posters/dhurandhar-2025.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("lrmmovie-pro-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function cacheResponse(request, response) {
  if (response && response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const update = fetch(request).then(response => cacheResponse(request, response));
  event.waitUntil(update.then(() => undefined).catch(() => undefined));

  if (request.mode === "navigate") {
    event.respondWith(
      update.catch(() => caches.match(request, { ignoreSearch: true })
        .then(cached => cached || caches.match("/index.html") || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(request)
      .then(cached => cached || update)
      .catch(() => update.catch(() => Response.error()))
  );
});
