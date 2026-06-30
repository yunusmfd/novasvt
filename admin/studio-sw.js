/**
 * Nova SVT — Studio Service Worker
 * يتيح عمل استوديو الدروس دون إنترنت بعد أوّل زيارة.
 */

const VERSION = "nova-studio-v1";

const PRECACHE = [
  "./",
  "studio.html",
  "css/studio.css",
  "js/studio.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
];

const EXTERNAL = [
  "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      // نتجاهل فشل أي رابط خارجي حتى لا يُفشل التثبيت كلّه
      Promise.allSettled([...PRECACHE, ...EXTERNAL].map((u) => cache.add(u)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  // structure.json: الشبكة أولاً (ليبقى محدّثاً)، ثم الذاكرة
  if (req.url.includes("structure.json")) {
    event.respondWith(
      fetch(req).then((res) => {
        const clone = res.clone();
        caches.open(VERSION).then((c) => c.put(req, clone)).catch(() => {});
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // الباقي: الذاكرة أولاً ثم الشبكة (مع تخزين الجديد)
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && (res.ok || res.type === "opaque")) {
          const clone = res.clone();
          caches.open(VERSION).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
    })
  );
});
