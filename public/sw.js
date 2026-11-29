const MEDIAPIPE_CACHE = "maro-mediapipe-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                key.startsWith("maro-mediapipe-") && key !== MEDIAPIPE_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Cache-first khusus aset statis MediaPipe (WASM ~14 MB & model tflite)
// agar ponsel pegawai tidak mengunduh ulang file besar ini setiap kunjungan.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (
    url.origin !== self.location.origin ||
    !url.pathname.startsWith("/mediapipe/")
  ) {
    return;
  }

  event.respondWith(
    caches.open(MEDIAPIPE_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      const response = await fetch(req);
      if (response && response.ok) {
        cache.put(req, response.clone()).catch(() => {});
      }
      return response;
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
