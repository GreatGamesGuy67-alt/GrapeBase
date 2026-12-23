const CACHE_NAME = "ggg67-storefront-v1";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./sites.html",
  "./style.css",
  "./app.js",
  "./manifest.json"
];

// Install: Cache static storefront files
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

// Activate: Clean up old caches when CACHE_NAME updates
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Fetch: Network-first for API calls, Cache-first for local UI files
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  // Never cache POST requests or PythonAnywhere API calls
  if (event.request.method !== "GET" || url.hostname.includes("pythonanywhere.com")) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request);
    })
  );
});
