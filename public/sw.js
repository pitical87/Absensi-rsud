const MEDIAPIPE_CACHE = "maro-mediapipe-v1";
const ASSETS_CACHE = "maro-assets-v1";
const MAX_ASSETS_ENTRIES = 80;
const STATIC_ROOT_FILES = new Set(["/favicon.svg", "/favicon_1.svg", "/icons.svg"]);

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const allowedCaches = new Set([MEDIAPIPE_CACHE, ASSETS_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) => key.startsWith("maro-") && !allowedCaches.has(key),
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function trimCache(cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length <= maxEntries) return;
  const excess = keys.length - maxEntries;
  await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
}

// Cache-first HANYA untuk aset publik statis same-origin:
// - /mediapipe/* (WASM ~14 MB & model tflite)
// - /assets/* (bundle JS/CSS Vite ber-content-hash immutable)
// - /favicon*.svg & /icons.svg
// TIDAK PERNAH meng-cache /api/* atau dokumen HTML agar data privat & sesi
// pengguna tidak pernah bocor atau kedaluwarsa.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return;
  if (url.origin !== self.location.origin) return;
  if (
    self.location.hostname === "localhost" ||
    self.location.hostname === "127.0.0.1"
  ) {
    return;
  }
  if (url.pathname.startsWith("/api/")) return;

  const isMediapipe = url.pathname.startsWith("/mediapipe/");
  const isHashedAsset =
    url.pathname.startsWith("/assets/") || STATIC_ROOT_FILES.has(url.pathname);

  if (!isMediapipe && !isHashedAsset) return;

  const cacheName = isMediapipe ? MEDIAPIPE_CACHE : ASSETS_CACHE;

  event.respondWith(
    caches.open(cacheName).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      try {
        const response = await fetch(req);
        if (response && response.ok && response.type === "basic") {
          cache
            .put(req, response.clone())
            .then(() => {
              if (!isMediapipe) {
                return trimCache(ASSETS_CACHE, MAX_ASSETS_ENTRIES);
              }
            })
            .catch(() => {});
        }
        return response;
      } catch {
        return new Response("", { status: 503, statusText: "Offline" });
      }
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};

  const targetUrl = data.url || "/";
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of clientList) {
        const clientUrl = new URL(client.url);

        if (clientUrl.origin === self.location.origin) {
          await client.focus();
          if ("navigate" in client) {
            await client.navigate(targetUrl);
            return;
          }
        }
      }
      if (self.clients.openWindow) {
        await self.clients.openWindow(targetUrl);
      }
    })(),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const data = payload.data || {};
  const title = payload.title || "Notifikasi";

  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || data.isi || "",
      icon: payload.icon || "/favicon.svg",
      badge: payload.badge || "/favicon.svg",
      data: { url: data.url || "/" },
      tag: data.id ? `notif-${data.id}` : undefined,
    }),
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clients) => {
      clients.forEach((client) => {
        client.postMessage({ type: "pushsubscriptionchange" });
      });
    }),
  );
});
