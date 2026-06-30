/**
 * Nova SVT — صفحة الدرس (Lesson)
 * ----------------------------------------------------------------------------
 * قلب المنصة. تبني صفحة درس موحّدة التصميم انطلاقاً من:
 *   - بيانات الدرس من unit.json (عنوان، مدّة، فيديو، صوت، مرفقات، اختبار).
 *   - محتوى الدرس الغني من ملف HTML منفصل لكل لغة (يُحقن داخل قالب موحّد).
 *   - لون الوحدة يُطبَّق على رأس الصفحة وعناصرها.
 * في نهاية الصفحة يُركَّب محرّك الاختبار المشترك (mountQuiz).
 *
 * التنقّل: أزرار الدرس السابق/التالي تعتمد ترتيب الدروس داخل الوحدة.
 */

import { app, esc } from "../core/dom.js";
import { t, ui } from "../core/i18n.js";
import { svg } from "../core/icons.js";
import { getLang, getUnitId, getLessonId } from "../core/state.js";
import {
  findUnit,
  loadUnit,
  findLessonInUnit,
  loadLessonHtml,
  resolveColor,
} from "../core/catalog.js";
import { go } from "../core/router.js";
import { ROUTES } from "../core/config.js";
import { mountQuiz } from "./quiz.js";

/** أيقونة نوع المرفق. */
const FILE_ICON = { pdf: "doc", word: "doc", ppt: "box", default: "download" };

/** بطاقة مرفق قابل للتحميل. */
function attachmentItem(att) {
  const icon = FILE_ICON[att.type] || FILE_ICON.default;
  const href = att.url || "#";
  const ext = (att.type || "file").toUpperCase();
  return `
    <a class="file-item" href="${esc(href)}" download target="_blank" rel="noopener">
      <span class="file-ic">${svg(icon, "ic")}</span>
      <span class="file-main">
        <span class="file-label">${esc(t(att.label))}</span>
        <span class="file-ext">${esc(ext)}</span>
      </span>
      <span class="file-dl">${svg("download", "ic")}</span>
    </a>`;
}

/** قسم الفيديو (إن وُجد رابط). */
function videoBlock(media) {
  const v = media?.video;
  if (!v) return "";
  const hasUrl = v.url && v.url.trim();
  const title = t(v.title || { ar: "", fr: "" });
  const length = v.length ? `<span class="media-len">${svg("clock", "ic")} ${esc(v.length)}</span>` : "";

  const body = hasUrl
    ? `<div class="video-frame"><iframe src="${esc(v.url)}" title="${esc(title)}" loading="lazy" allowfullscreen></iframe></div>`
    : `<div class="media-placeholder">${svg("video", "ic")}<p>${ui("media_soon")}</p></div>`;

  return `
    <section class="lesson-block">
      <h2 class="block-title">${svg("video", "ic")} ${ui("lesson_video")}</h2>
      ${title ? `<p class="media-cap">${esc(title)} ${length}</p>` : ""}
      ${body}
    </section>`;
}

/** قسم الصوت (إن وُجد رابط). */
function audioBlock(media) {
  const a = media?.audio;
  if (!a || !a.url || !a.url.trim()) return "";
  return `
    <section class="lesson-block">
      <h2 class="block-title">${svg("play", "ic")} ${ui("lesson_audio")}</h2>
      <audio controls src="${esc(a.url)}" style="width:100%"></audio>
    </section>`;
}

/** قسم المرفقات (إن وُجدت). */
function filesBlock(attachments) {
  const list = attachments || [];
  if (list.length === 0) return "";
  return `
    <section class="lesson-block">
      <h2 class="block-title">${svg("download", "ic")} ${ui("lesson_files")}</h2>
      <div class="file-list">${list.map(attachmentItem).join("")}</div>
    </section>`;
}

/** أزرار التنقّل بين دروس الوحدة. */
function navButtons(unitId, lessons, currentId) {
  const idx = lessons.findIndex((l) => l.id === currentId);
  const prev = idx > 0 ? lessons[idx - 1] : null;
  const next = idx >= 0 && idx < lessons.length - 1 ? lessons[idx + 1] : null;

  const prevBtn = prev
    ? `<button class="lesson-nav-btn" data-go="${esc(prev.id)}">${svg("arrow", "ic")} <span><small>${ui("prev_lesson")}</small>${esc(t(prev.title))}</span></button>`
    : `<span></span>`;
  const nextBtn = next
    ? `<button class="lesson-nav-btn next" data-go="${esc(next.id)}"><span><small>${ui("next_lesson")}</small>${esc(t(next.title))}</span> ${svg("chevR", "ic")}</button>`
    : `<span></span>`;

  return `<nav class="lesson-nav">${prevBtn}${nextBtn}</nav>`;
}

export async function renderLesson() {
  const unitId = getUnitId();
  const lessonId = getLessonId();
  const lang = getLang();

  const unitCtx = findUnit(unitId);
  if (!unitCtx) {
    go(ROUTES.levels);
    return;
  }
  const { unit, level } = unitCtx;
  const color = resolveColor(unit.color);

  // حالة تحميل
  app().innerHTML = `<div class="wrap" style="padding-block:88px;text-align:center;color:var(--text-2)">…</div>`;

  // تحميل فهرس الوحدة + محتوى الدرس بالتوازي
  const unitData = await loadUnit(unitId);
  const lessons = (unitData.lessons || []).sort((a, b) => (a.order || 0) - (b.order || 0));
  const lesson = findLessonInUnit(unitData, lessonId);

  if (!lesson) {
    go(ROUTES.units, level.id);
    return;
  }

  const html = await loadLessonHtml(unitId, lessonId, lang);

  const duration = lesson.duration
    ? `<span class="lmeta">${svg("clock", "ic")} ${lesson.duration} ${ui("min")}</span>`
    : "";
  const quizCount = (lesson.quiz || []).length
    ? `<span class="lmeta">${svg("quiz", "ic")} ${(lesson.quiz || []).length} ${ui("questions")}</span>`
    : "";
  const fileCount = (lesson.attachments || []).length
    ? `<span class="lmeta">${svg("download", "ic")} ${(lesson.attachments || []).length} ${ui("lesson_files")}</span>`
    : "";

  app().innerHTML = `
    <article class="lesson-page" style="--unit-color:${color.hex};--unit-tint:${color.tint}">
      <div class="wrap">
        <button class="back-link" id="backUnit">
          ${svg("arrow", "ic")} ${ui("back_unit")}
        </button>

        <header class="lesson-hero">
          <span class="lesson-hero-unit">${esc(level.code)} • ${ui("unit_label")} ${unit.number}</span>
          <h1 class="lesson-hero-title">${esc(t(lesson.title))}</h1>
          <p class="lesson-hero-sum">${esc(t(lesson.summary || { ar: "", fr: "" }))}</p>
          <div class="lesson-hero-meta">${duration}${quizCount}${fileCount}</div>
        </header>

        <section class="lesson-block">
          <div class="lesson-content">${html}</div>
        </section>

        ${videoBlock(lesson.media)}
        ${audioBlock(lesson.media)}
        ${filesBlock(lesson.attachments)}

        <section class="lesson-block quiz-block">
          <div id="quizInner"></div>
        </section>

        ${navButtons(unitId, lessons, lessonId)}
      </div>
    </article>`;

  // التنقّل
  app().querySelector("#backUnit")
    .addEventListener("click", () => go(ROUTES.units, level.id));
  app().querySelectorAll(".lesson-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => go(ROUTES.lesson, unitId, btn.dataset.go));
  });

  // محرّك الاختبار — نمرّر كائناً متوافقاً مع mountQuiz
  mountQuiz({
    id: `${unitId}/${lessonId}`,
    level: level.id,
    quiz: lesson.quiz || [],
  });
}
