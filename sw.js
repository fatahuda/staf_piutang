const CACHE_NAME = "buku-piutang-pwa-v2";
const ASSETS_TO_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
  "./
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE).catch(() => {});
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Jangan cache permintaan ke Google Apps Script / API eksternal
  if (url.hostname.includes("script.google.com") || url.hostname.includes("googleusercontent.com")) {
    return;
  }

  // Hanya tangani request same-origin untuk aset aplikasi
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cachedRes) => {
        const networkFetch = fetch(req)
          .then((netRes) => {
            if (netRes && netRes.status === 200 && netRes.type === "basic") {
              const copyRes = netRes.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copyRes));
            }
            return netRes;
          })
          .catch(() => cachedRes);

        return cachedRes || networkFetch;
      })
    );
  }
});
