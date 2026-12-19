/* جيمي — service worker
   كل الكاشات بتاعت التطبيق ده بادئتها "gymplan-".
   عند التنشيط بنمسح كاشات gymplan القديمة بس، وأي كاش تابع لتطبيق تاني
   على نفس الدومين (زي أداة ESP32) بنسيبه زي ما هو. */
const PREFIX = "gymplan-";
const VERSION = "v6";
const CACHE = PREFIX + VERSION;
const LEGACY = ["gym-v1", "gym-v2", "gym-v3", "gym-v4"];
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys
        .filter(k => (k.startsWith(PREFIX) && k !== CACHE) || LEGACY.includes(k))
        .map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const sameOrigin = new URL(e.request.url).origin === self.location.origin;
  if (!sameOrigin) return;
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(e.request).then(hit => hit || caches.match("./index.html")))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match("./index.html")))
  );
});
