// Service Worker: speichert nur die App-Dateien für den Offline-Betrieb. Keine Nutzerdaten.
// Bei jeder Änderung an den Dateien VERSION hochzählen, damit Sarah die neue Fassung bekommt.
const VERSION = 'v1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'nup.js', 'pdf-lib.min.js', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Netz zuerst (immer aktuell), bei fehlender Verbindung aus dem Cache
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
