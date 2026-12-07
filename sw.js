const CACHE_NAME = "weather-modern-gh-v16";
const STATIC_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json"
];

// Насб ва кэш кардани файлҳои асосӣ
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

// Тоза кардани кэшҳои кӯҳна ҳангоми тағйири CACHE_NAME
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Идоракунии дархостҳо: API-и обу ҳаворо аз шабака мегирад, файлҳоро аз кэш + шабака
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Дархостҳои Open-Meteo (обу ҳаво ва ҷустуҷӯ) — аввал шабака, агар набошад кэш
  if (url.hostname.includes("open-meteo.com")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Файлҳои дохилии барнома дар GitHub Pages
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);

        return cached || networkFetch;
      })
    );
  }
});
