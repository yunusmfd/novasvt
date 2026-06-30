/**
 * Nova SVT — الموجّه (Router)
 * ----------------------------------------------------------------------------
 * موجّه بسيط يعتمد على hash العنوان، فيعمل كموقع ساكن على GitHub Pages
 * وNetlify دون أي إعداد، ويدعم الروابط القابلة للمشاركة وزر الرجوع.
 *
 * الأنماط المدعومة:
 *   #/                      → الرئيسية
 *   #/lessons               → بوّابة الدروس (المستوى الافتراضي)
 *   #/lessons/{levelId}     → بوّابة الدروس عند مستوى محدّد
 *   #/lesson/{lessonId}     → صفحة درس
 *   #/lab                   → المختبر
 *   #/about                 → عن المنصة
 *
 * تصميمياً: لا يستورد الموجّه صفحات العرض. يستقبل دالة onChange من main.js
 * وينادي بها عند كل تغيّر، فيبقى مستقلاً عن طبقة العرض (لا اعتماد دائري).
 *
 * ملاحظة: روابط التنقّل داخل الصفحة (مثل فهرس الدرس) يجب ألّا تستعمل hash
 * كي لا تتعارض مع المسارات — تُمرَّر بالتمرير عبر JavaScript بدل ذلك.
 */

import { ROUTES, DEFAULT_LEVEL } from "./config.js";
import { setRoute } from "./state.js";

let _onChange = null;

/** يحوّل سلسلة hash إلى كائن مسار. */
export function parseHash(hash) {
  const clean = (hash || "").replace(/^#/, "").replace(/^\/+/, "");
  const parts = clean.split("/").filter(Boolean);

  if (parts.length === 0) return { view: ROUTES.home };

  const [segment, p1, p2] = parts;
  switch (segment) {
    // بوّابة المستويات الهرمية الجديدة
    case "levels":
      return { view: ROUTES.levels };
    // وحدات مستوى معيّن: #/units/{levelId}
    case "units":
      return { view: ROUTES.units, levelId: p1 || DEFAULT_LEVEL };
    // صفحة درس داخل وحدة: #/lesson/{unitId}/{lessonId}
    case "lesson":
      return p1 && p2
        ? { view: ROUTES.lesson, unitId: p1, lessonId: p2 }
        : { view: ROUTES.levels };
    // المدونة وقائمتها
    case "blog":
      return { view: ROUTES.blog };
    case "post":
      return p1
        ? { view: ROUTES.post, postId: p1 }
        : { view: ROUTES.blog };
    case "lab":
      return { view: ROUTES.lab };
    case "about":
      return { view: ROUTES.about };
    case "home":
      return { view: ROUTES.home };
    default:
      return { view: ROUTES.home };
  }
}

/** يقرأ العنوان الحالي، يحدّث الحالة، ثم ينادي دالة العرض. */
function applyRoute() {
  const route = parseHash(location.hash);

  switch (route.view) {
    case ROUTES.units:
      setRoute({ view: route.view, levelId: route.levelId, unitId: null, lessonId: null });
      break;
    case ROUTES.lesson:
      setRoute({ view: route.view, unitId: route.unitId, lessonId: route.lessonId });
      break;
    case ROUTES.post:
      setRoute({ view: route.view, postId: route.postId });
      break;
    default:
      setRoute({ view: route.view });
  }

  window.scrollTo({ top: 0 });
  if (_onChange) _onChange(route);
}

/** يهيّئ الموجّه ويعالج المسار الحالي مباشرة. */
export function initRouter(onChange) {
  _onChange = onChange;
  window.addEventListener("hashchange", applyRoute);
  applyRoute();
}

/** ينتقل برمجياً إلى مسار (مثال: "/units/tcs"). يفرض إعادة العرض إن لم يتغيّر. */
export function navigate(path) {
  const target = "#" + (path.startsWith("/") ? path : "/" + path);
  if (location.hash === target) applyRoute();
  else location.hash = target;
}

/** اختصارات تنقّل دلالية تُستعمل في الأزرار البرمجية. */
export function go(view, ...params) {
  switch (view) {
    case ROUTES.levels:
      navigate("/levels");
      break;
    case ROUTES.units:
      navigate(params[0] ? `/units/${params[0]}` : "/levels");
      break;
    case ROUTES.lesson:
      navigate(`/lesson/${params[0]}/${params[1]}`);
      break;
    case ROUTES.blog:
      navigate("/blog");
      break;
    case ROUTES.post:
      navigate(`/post/${params[0]}`);
      break;
    case ROUTES.home:
      navigate("/");
      break;
    default:
      navigate(`/${view}`);
  }
}
