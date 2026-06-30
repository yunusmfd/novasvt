/**
 * Nova SVT — الفهرس الهرمي (Catalog)
 * ----------------------------------------------------------------------------
 * طبقة المحتوى الجديدة التي تقرأ البنية الهرمية:
 *   سلك ← مستوى ← وحدة ← دروس.
 *
 * مصادر البيانات:
 *   data/structure.json            → الهيكل الكامل (أسلاك، مستويات، وحدات، ألوان).
 *   data/units/{unitId}/unit.json  → فهرس دروس وحدة (يُحمَّل عند الطلب فقط).
 *   data/units/{unitId}/lessons/{lessonId}.{lang}.html → محتوى الدرس الغني.
 *   data/blog/posts.json           → مقالات المدونة.
 *   data/labs/experiments.json     → تجارب المختبر.
 *
 * فلسفة التصميم:
 *   - البنية تُحمَّل مرّة واحدة عند الإقلاع (خفيفة).
 *   - فهارس الوحدات ومحتوى الدروس تُحمَّل كسولاً (lazy) عند فتحها، وتُخزَّن
 *     مؤقتاً في الذاكرة كي لا تُجلب مرتين.
 *   - لا يلمس هذا الملف الـ DOM؛ يوفّر البيانات فقط.
 */

/* ── مسارات البيانات ────────────────────────────────────────────────────── */
const STRUCTURE_URL = "data/structure.json";
const BLOG_URL = "data/blog/posts.json";
const LABS_URL = "data/labs/experiments.json";
const unitUrl = (unitId) => `data/units/${unitId}/unit.json`;
const lessonHtmlUrl = (unitId, lessonId, lang) =>
  `data/units/${unitId}/lessons/${lessonId}.${lang}.html`;

/* ── المخزن الداخلي ─────────────────────────────────────────────────────── */
let _structure = null;
let _blog = null;
let _labs = null;
let _ready = false;

/** ذاكرة مؤقّتة لفهارس الوحدات ومحتوى الدروس (تُملأ عند الطلب). */
const _unitCache = new Map(); // unitId → unit.json
const _htmlCache = new Map(); // `${unitId}/${lessonId}/${lang}` → string

/** خرائط بحث سريعة تُبنى من البنية عند الإقلاع. */
const _levelIndex = new Map(); // levelId → { level, stage }
const _unitIndex = new Map();  // unitId  → { unit, level, stage }

/* ── أدوات جلب ──────────────────────────────────────────────────────────── */
async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
  return res.text();
}

/* ── الإقلاع ────────────────────────────────────────────────────────────── */

/**
 * يحمّل البنية والمدونة والمختبر بالتوازي، ويبني خرائط البحث.
 * فشل المدونة أو المختبر لا يوقف المنصة (يُتجاهل بقائمة فارغة).
 * فشل البنية نفسها يُرمى ليعالجه المتصل.
 */
export async function loadCatalog() {
  const [structure, blog, labs] = await Promise.all([
    fetchJSON(STRUCTURE_URL),
    fetchJSON(BLOG_URL).catch((e) => {
      console.warn("تعذّر تحميل المدونة:", e.message);
      return { categories: [], posts: [] };
    }),
    fetchJSON(LABS_URL).catch((e) => {
      console.warn("تعذّر تحميل المختبر:", e.message);
      return { experimentTypes: [], experiments: [] };
    }),
  ]);

  _structure = structure;
  _blog = blog;
  _labs = labs;
  buildIndexes();
  _ready = true;

  return { structure: _structure, blog: _blog, labs: _labs };
}

/** يبني خرائط البحث السريع (مستوى/وحدة) من البنية الهرمية. */
function buildIndexes() {
  _levelIndex.clear();
  _unitIndex.clear();
  for (const stage of _structure.stages || []) {
    for (const level of stage.levels || []) {
      _levelIndex.set(level.id, { level, stage });
      for (const unit of level.units || []) {
        _unitIndex.set(unit.id, { unit, level, stage });
      }
    }
  }
}

/* ── وصول للبنية ────────────────────────────────────────────────────────── */

export const isReady = () => _ready;
export const getStructure = () => _structure;
export const getStages = () => _structure?.stages || [];
export const getUnitColors = () => _structure?.unitColors || {};

/** كل المستويات مسطّحة (للقوائم المختصرة). */
export function getAllLevels() {
  const out = [];
  for (const stage of getStages()) out.push(...(stage.levels || []));
  return out;
}

/** سياق مستوى بمعرّفه: { level, stage } أو null. */
export const findLevel = (levelId) => _levelIndex.get(levelId) || null;

/** سياق وحدة بمعرّفها: { unit, level, stage } أو null. */
export const findUnit = (unitId) => _unitIndex.get(unitId) || null;

/**
 * يحلّ لون وحدة إلى قيمه الفعلية (hex + tint + تسمية).
 * يقبل اسم اللون (مثل "green") ويعيد الكائن من unitColors، أو احتياطياً
 * كائناً بلون رمادي إن لم يوجد.
 */
export function resolveColor(colorName) {
  const colors = getUnitColors();
  return (
    colors[colorName] || {
      hex: "#6e817a",
      tint: "#eef2f0",
      label: { ar: "", fr: "" },
    }
  );
}

/* ── وصول للوحدات (تحميل كسول) ──────────────────────────────────────────── */

/**
 * يحمّل فهرس وحدة (unit.json) ويخزّنه مؤقتاً. يعيد { unitId, lessons: [...] }.
 * إن لم يوجد ملف الوحدة بعد (لم تُنشأ دروسها)، يعيد فهرساً فارغاً بدل الرمي.
 */
export async function loadUnit(unitId) {
  if (_unitCache.has(unitId)) return _unitCache.get(unitId);
  let data;
  try {
    data = await fetchJSON(unitUrl(unitId));
  } catch (e) {
    console.warn(`فهرس الوحدة غير متوفّر بعد "${unitId}":`, e.message);
    data = { unitId, lessons: [] };
  }
  _unitCache.set(unitId, data);
  return data;
}

/** يجد بيانات درس داخل فهرس وحدة محمّل مسبقاً، أو null. */
export function findLessonInUnit(unitData, lessonId) {
  return (unitData?.lessons || []).find((l) => l.id === lessonId) || null;
}

/**
 * يحمّل محتوى الدرس الغني (HTML) للغة معيّنة ويخزّنه مؤقتاً.
 * عند الفشل (ملف غير موجود) يعيد فقرة بديلة لطيفة بدل الرمي.
 */
export async function loadLessonHtml(unitId, lessonId, lang) {
  const key = `${unitId}/${lessonId}/${lang}`;
  if (_htmlCache.has(key)) return _htmlCache.get(key);
  let html;
  try {
    html = await fetchText(lessonHtmlUrl(unitId, lessonId, lang));
  } catch (e) {
    console.warn(`محتوى الدرس غير متوفّر "${key}":`, e.message);
    html =
      lang === "fr"
        ? "<p>Le contenu de ce cours sera bientôt disponible.</p>"
        : "<p>سيتوفّر محتوى هذا الدرس قريباً.</p>";
  }
  _htmlCache.set(key, html);
  return html;
}

/* ── وصول للمدونة ───────────────────────────────────────────────────────── */

export const getBlog = () => _blog || { categories: [], posts: [] };
export const getBlogPosts = () => getBlog().posts || [];
export const getBlogCategories = () => getBlog().categories || [];

/** مقالة بمعرّفها، أو null. */
export const findPost = (postId) =>
  getBlogPosts().find((p) => p.id === postId) || null;

/** تصنيف مقالة بمعرّفه (للون والاسم)، أو null. */
export const findCategory = (catId) =>
  getBlogCategories().find((c) => c.id === catId) || null;

/** المقالات مرتّبة: المثبّتة أولاً ثم الأحدث تاريخاً. */
export function getSortedPosts() {
  return [...getBlogPosts()].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return (b.date || "").localeCompare(a.date || "");
  });
}

/* ── وصول للمختبر ───────────────────────────────────────────────────────── */

export const getLabs = () => _labs || { experimentTypes: [], experiments: [] };
export const getExperiments = () => getLabs().experiments || [];
export const getExperimentTypes = () => getLabs().experimentTypes || [];

/** تجربة بمعرّفها، أو null. */
export const findExperiment = (expId) =>
  getExperiments().find((e) => e.id === expId) || null;

/** نوع تجربة بمعرّفه (للأيقونة والاسم)، أو null. */
export const findExperimentType = (typeId) =>
  getExperimentTypes().find((t) => t.id === typeId) || null;
