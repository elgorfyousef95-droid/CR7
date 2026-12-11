const CACHE_NAME = "lelo-shell-v1";
const APP_SHELL = ["/", "/manifest.json"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
      }
      return response;
    }).catch(async () => (await caches.match(request)) || (await caches.match("/"))),
  );
});

self.addEventListener("push", (event) => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch { payload = { title: "LELO CHAT", body: event.data?.text?.() || "لديك إشعار جديد." }; }
  const title = payload.title || "LELO CHAT";
  const options = {
    body: payload.body || "لديك تحديث جديد.",
    icon: "/icons/icon-192.svg",
    badge: "/icons/icon-192.svg",
    data: { url: payload.url || "/", notificationId: payload.notificationId || null },
    tag: payload.notificationId || "lelo-notification",
    renotify: false,
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = event.notification.data?.url || "/";
  const parsed = new URL(raw, self.location.origin);
  if (parsed.origin !== self.location.origin) return;
  let route = parsed.pathname + parsed.search + parsed.hash;
  if (parsed.pathname.endsWith("/chat.html")) route = "/?tab=chats" + (parsed.search ? "&" + parsed.search.slice(1) : "");
  else if (parsed.pathname.endsWith("/notifications.html")) route = "/?show_notifications=1";
  else if (parsed.pathname.endsWith("/members.html") || parsed.pathname.endsWith("/member.html")) route = "/?tab=contacts" + parsed.search;
  else if (parsed.pathname.endsWith("/live.html")) route = "/?tab=calls";
  else if (!parsed.pathname.startsWith("/")) route = "/";
  const target = new URL(route, self.location.origin);
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if ("focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(target.href);
        return;
      }
    }
    await clients.openWindow(target.href);
  })());
});
