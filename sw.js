/* Fiches.ma — Service Worker (PWA installable + cache hors-ligne) */
const CACHE = "fiches-ma-v67";
/* Pré-cache minimal : le reste (admin, pdf, pages secondaires) est mis en cache
   à la demande pendant la navigation pour ne pas ralentir le premier chargement. */
const ASSETS = [
  "./",
  "./index.html",
  "./auth.html",
  "./feed.html",
  "./manifest.webmanifest",
  "./assets/css/app.css",
  "./assets/css/landing.css",
  "./assets/css/print.css",
  "./assets/images/logo.svg",
  "./assets/images/favicon.svg",
  "./assets/images/icon-192.png",
  "./assets/images/icon-512.png",
  "./assets/js/config.js",
  "./assets/js/core.js",
  "./assets/js/data.js",
  "./assets/js/cloud.js",
  "./assets/js/reviews.js",
  "./assets/js/feed.js",
  "./locales/ar.js",
  "./locales/fr.js",
  "./locales/en.js",
  "./locales/es.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS).catch(function () {});
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf("/api/") >= 0 || url.pathname.indexOf("/functions/") >= 0) return;
  /* Vidéo promo : laisser le navigateur gérer les requêtes Range (lecture fluide). */
  if (url.pathname.indexOf("/assets/images/video/") >= 0) return;
  event.respondWith(
    fetch(request)
      .then(function (response) {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      })
      .catch(function () {
        return caches.match(request).then(function (cached) {
          return cached || caches.match("./index.html");
        });
      })
  );
});
