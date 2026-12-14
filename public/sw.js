/* SmartBook360 v2 service worker: the app shell opens without a connection. API calls are never cached or intercepted. */
const CACHE = "sb2-v1";
/** "/mobile-v2" when served behind the web app, "" when standalone: taken from the scope this worker was registered with. */
const BASE = new URL(self.registration.scope).pathname.replace(/\/+$/, "");
self.addEventListener("install", (e) => e.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/") || !(u.pathname === BASE || u.pathname.startsWith(`${BASE}/`) || BASE === "")) return;
  const cacheFirst = u.pathname.startsWith(`${BASE}/_next/static/`) || /\.(png|ico)$/.test(u.pathname);
  e.respondWith(
    cacheFirst
      ? caches.match(e.request).then((hit) => hit || fetch(e.request).then((r) => (r.ok && caches.open(CACHE).then((c) => c.put(e.request, r.clone())), r)))
      : fetch(e.request).then((r) => (r.ok && caches.open(CACHE).then((c) => c.put(e.request, r.clone())), r)).catch(() => caches.match(e.request).then((m) => m || caches.match(BASE || "/"))),
  );
});
