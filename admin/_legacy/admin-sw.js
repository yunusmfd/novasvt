/**
 * Nova SVT — Admin Panel Service Worker
 * =============================================================================
 * يُتيح عمل لوحة الإدارة بدون إنترنت بعد أول زيارة.
 * 
 * ملاحظة: هذا Service Worker خاص بـ /admin/ فقط.
 * المنصة الرئيسية (index.html) تحتاج إنترنت.
 */

const VERSION = "admin-panel-v1";

/** ملفات admin التي تُخزَّن عند التثبيت */
const PRECACHE = [
  "./",
  "index.html",
  "css/admin.css",
  "js/editor.js",
  "README.md"
];

/** الخطوط من Google CDN */
const EXTERNAL_URLS = [
  "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&family=IBM+Plex+Mono:wght@400;500;600&display=swap",
  "https://cdn.quilljs.com/1.3.6/quill.snow.css",
  "https://cdn.quilljs.com/1.3.6/quill.js"
];

// ────────────────────────────────────────────────────────────────────────────
// التثبيت: تخزين الملفات الأساسية
// ────────────────────────────────────────────────────────────────────────────

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => {
      return cache.addAll(PRECACHE);
    })
  );
  self.skipWaiting();
});

// ────────────────────────────────────────────────────────────────────────────
// التفعيل: حذف الإصدارات القديمة
// ────────────────────────────────────────────────────────────────────────────

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== VERSION)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// ────────────────────────────────────────────────────────────────────────────
// الجلب: استراتيجية "Offline First"
// ────────────────────────────────────────────────────────────────────────────

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // لا تخزّن POST requests
  if (request.method !== 'GET') {
    return;
  }

  // ملفات admin محلية: الذاكرة أولاً
  if (url.origin === self.location.origin && url.pathname.includes('/admin/')) {
    event.respondWith(
      caches.match(request).then((response) => {
        return response || fetch(request).then((res) => {
          if (!res || res.status !== 200 || res.type === 'error') {
            return res;
          }
          const cloned = res.clone();
          caches.open(VERSION).then((cache) => {
            cache.put(request, cloned);
          });
          return res;
        });
      }).catch(() => {
        // في الـ Offline: حاول من الذاكرة
        return caches.match(request);
      })
    );
    return;
  }

  // الخطوط والمكتبات الخارجية: من الشبكة مع fallback
  if (EXTERNAL_URLS.some((url) => request.url.includes(url))) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (!res || res.status !== 200) {
            return res;
          }
          const cloned = res.clone();
          caches.open(VERSION).then((cache) => {
            cache.put(request, cloned);
          });
          return res;
        })
        .catch(() => {
          return caches.match(request);
        })
    );
    return;
  }

  // بقية الطلبات: من الشبكة مباشرةً
  event.respondWith(fetch(request));
});
