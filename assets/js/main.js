/**
 * Nova SVT — نقطة الإقلاع (Main)
 * ----------------------------------------------------------------------------
 * تجمع كل الوحدات وتشغّل المنصة:
 *   1) حقن الشعار وأيقونات أزرار الواجهة.
 *   2) تهيئة المظهر (الوضع الليلي) واللغة المخزَّنة.
 *   3) ربط التنقّل والقائمة الجانبية.
 *   4) تحميل المحتوى الهرمي (structure + blog + labs).
 *   5) تشغيل الموجّه الذي يوزّع العرض على الصفحات حسب الرابط.
 *
 * البنية الجديدة هرمية: سلك ← مستوى ← وحدة ← درس، مع مدونة ومختبر تجارب.
 */

import { STORAGE_KEYS, DEFAULT_LANG, ROUTES, APP_NAME } from "./core/config.js";
import { get, set } from "./core/storage.js";
import { t, ui, setLanguage } from "./core/i18n.js";
import { LOGO, svg } from "./core/icons.js";
import { initTheme } from "./core/theme.js";
import { loadCatalog, findUnit, findLevel, findPost } from "./core/catalog.js";
import { initRouter } from "./core/router.js";
import { getLang, getView, getLevelId, getUnitId, getLessonId, getPostId } from "./core/state.js";
import { app } from "./core/dom.js";
import { initNav, updateNavActive } from "./components/nav.js";
import { initDrawer, closeDrawer } from "./components/drawer.js";
import { renderHome } from "./views/home.js";
import { renderLevels } from "./views/levels.js";
import { renderUnits } from "./views/units.js";
import { renderLesson } from "./views/lesson.js";
import { renderLab } from "./views/lab.js";
import { renderBlog, renderPost } from "./views/blog.js";
import { renderAbout } from "./views/about.js";

/** أيّ رابط تنقّل يُبرز لكل صفحة (الصفحات الفرعية تتبع رابطاً رئيسياً). */
const NAV_KEY = {
  [ROUTES.units]: ROUTES.levels,
  [ROUTES.lesson]: ROUTES.levels,
  [ROUTES.post]: ROUTES.blog,
};

/** يوزّع العرض على الصفحة المناسبة ثم يحدّث التنقّل ويغلق القائمة. */
function render() {
  const view = getView();
  switch (view) {
    case ROUTES.home:   renderHome();   break;
    case ROUTES.levels: renderLevels(); break;
    case ROUTES.units:  renderUnits();  break;
    case ROUTES.lesson: renderLesson(); break;
    case ROUTES.lab:    renderLab();    break;
    case ROUTES.blog:   renderBlog();   break;
    case ROUTES.post:   renderPost();   break;
    case ROUTES.about:  renderAbout();  break;
    default:            renderHome();
  }
  updateNavActive(NAV_KEY[view] || view);
  closeDrawer();
  updateTitle(view);
  app().focus(); // نقل التركيز إلى المحتوى عند تبديل الصفحة (إتاحة الوصول)
}

/** يضبط عنوان الصفحة حسب الوجهة (يفيد شريط التبويب والمشاركة وSEO). */
function updateTitle(view) {
  let prefix = "";
  if (view === ROUTES.lesson) {
    const ctx = findUnit(getUnitId());
    if (ctx) prefix = t(ctx.unit.name);
  } else if (view === ROUTES.units) {
    const ctx = findLevel(getLevelId());
    prefix = ctx ? t(ctx.level.name) : ui("nav_lessons");
  } else if (view === ROUTES.levels) {
    prefix = ui("nav_lessons");
  } else if (view === ROUTES.lab) {
    prefix = ui("nav_lab");
  } else if (view === ROUTES.blog) {
    prefix = ui("nav_blog");
  } else if (view === ROUTES.post) {
    const post = findPost(getPostId());
    if (post) prefix = t(post.title);
  } else if (view === ROUTES.about) {
    prefix = ui("nav_about");
  }
  document.title = prefix ? `${prefix} — ${APP_NAME}` : ui("doc_title");
}

/** رسالة مركزية بسيطة داخل حاوية العرض (تحميل/خطأ). */
function centerMessage(html) {
  app().innerHTML = `<div class="wrap" style="padding-block:88px;text-align:center;color:var(--text-2)">${html}</div>`;
}

async function boot() {
  // 1) الشعار وأيقونات أزرار الواجهة
  const logo = document.getElementById("brandLogo");
  if (logo) logo.innerHTML = LOGO;
  const menuBtn = document.getElementById("menuBtn");
  if (menuBtn) menuBtn.innerHTML = svg("menu");
  const drawerClose = document.getElementById("drawerClose");
  if (drawerClose) drawerClose.innerHTML = svg("close");

  // 2) المظهر واللغة
  initTheme();
  setLanguage(get(STORAGE_KEYS.lang, DEFAULT_LANG));

  // 3) التنقّل والقائمة — عند تغيير اللغة: نحفظها ونعيد العرض
  initNav(() => {
    set(STORAGE_KEYS.lang, getLang());
    render();
  });
  initDrawer();

  // 4) تحميل المحتوى الهرمي
  centerMessage(t({ ar: "…جارٍ التحميل", fr: "Chargement…" }));
  try {
    await loadCatalog();
  } catch (err) {
    console.error("فشل تحميل المحتوى:", err);
    centerMessage(
      t({
        ar: "تعذّر تحميل المحتوى. إن كنت تفتح الملف محلياً، شغّل خادماً محلياً ثم أعد التحميل.",
        fr: "Échec du chargement. En local, lancez un serveur web puis rechargez la page.",
      })
    );
    return;
  }

  // 5) تشغيل الموجّه (يعالج الرابط الحالي مباشرةً ويستدعي render)
  initRouter(render);

  // 6) تسجيل عامل الخدمة للعمل دون إنترنت (HTTPS أو localhost فقط)
  registerServiceWorker();
}

/**
 * يسجّل عامل الخدمة على المواقع المنشورة فقط (HTTPS).
 * أثناء التطوير المحلّي (localhost) يُعطَّل التخزين المؤقّت ويُلغى أي عامل خدمة
 * عالق، حتى ترى تعديلاتك فوراً دون أي التباس.
 */
function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  const host = location.hostname;
  const isLocal =
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "" ||
    host === "[::1]" ||
    host.endsWith(".local") ||
    host.startsWith("192.168.") ||
    host.startsWith("10.");

  if (isLocal) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
    if (window.caches) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
    return;
  }

  const reg = () => navigator.serviceWorker.register("sw.js").catch(() => {});
  if (document.readyState === "complete") reg();
  else window.addEventListener("load", reg, { once: true });
}

boot();
