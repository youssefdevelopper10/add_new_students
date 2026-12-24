/* Fiches.ma — Service Worker (PWA installable + cache hors-ligne) */
const CACHE = "fiches-ma-v22";
const ASSETS = [
  "./",
  "./index.html",
  "./generator.html",
  "./joudada.html",
  "./bibliotheque.html",
  "./mes-fiches.html",
  "./auth.html",
  "./settings.html",
  "./admin.html",
  "./messages.html",
  "./profil.html",
  "./editeur.html",
  "./partage.html",
  "./reset-password.html",
  "./cgu.html",
  "./confidentialite.html",
  "./contact.html",
  "./manifest.webmanifest",
  "./assets/css/base.css",
  "./assets/css/layout.css",
  "./assets/css/components.css",
  "./assets/css/rtl.css",
  "./assets/css/print.css",
  "./assets/css/admin.css",
  "./assets/img/logo.svg",
  "./assets/img/favicon.svg",
  "./assets/img/icon-192.png",
  "./assets/img/icon-512.png",
  "./assets/js/config.js",
  "./assets/js/core.js",
  "./assets/js/data.js",
  "./assets/js/cloud.js",
  "./assets/js/api.js",
  "./assets/js/affiche.js",
  "./assets/js/auth.js",
  "./assets/js/settings.js",
  "./assets/js/reset-password.js",
  "./assets/js/generator.js",
  "./assets/js/library.js",
  "./assets/js/mes-fiches.js",
  "./assets/js/joudada-view.js",
  "./assets/js/modal.js",
  "./assets/js/editeur.js",
  "./assets/js/partage.js",
  "./assets/js/export-word.js",
  "./assets/js/export-pdf.js",
  "./assets/js/vendor/html2pdf.bundle.min.js",
  "./assets/js/admin.js",
  "./assets/js/messages.js",
  "./assets/js/profil.js",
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
  event.respondWith(
    fetch(request, { cache: "no-store" })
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
