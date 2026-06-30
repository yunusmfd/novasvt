/**
 * Nova SVT — صفحة وحدات المستوى (Units)
 * ----------------------------------------------------------------------------
 * تعرض وحدات مستوى معيّن، كلٌّ بلونها المميّز. تحت كل وحدة تُحمّل قائمة دروسها
 * كسولاً من unit.json. النقر على درس ينقل إلى صفحته (#/lesson/{unit}/{lesson}).
 */

import { app, esc } from "../core/dom.js";
import { t, ui } from "../core/i18n.js";
import { svg } from "../core/icons.js";
import { findLevel, loadUnit, resolveColor } from "../core/catalog.js";
import { getLevelId } from "../core/state.js";
import { go } from "../core/router.js";
import { ROUTES } from "../core/config.js";

/** صفّ درس داخل وحدة. */
function lessonRow(unitId, lesson) {
  const dur = lesson.duration
    ? `<span class="lesson-dur">${svg("clock", "ic")} ${lesson.duration} ${ui("min")}</span>`
    : "";
  const qz = (lesson.quiz || []).length
    ? `<span class="lesson-qz">${svg("quiz", "ic")} ${(lesson.quiz || []).length} ${ui("questions")}</span>`
    : "";
  return `
    <button class="lesson-row" data-unit="${esc(unitId)}" data-lesson="${esc(lesson.id)}">
      <span class="lesson-row-main">
        <span class="lesson-row-title">${esc(t(lesson.title))}</span>
        <span class="lesson-row-sub">${esc(t(lesson.summary || { ar: "", fr: "" }))}</span>
      </span>
      <span class="lesson-row-meta">${dur}${qz}</span>
      <span class="lesson-row-go">${svg("chevR", "ic")}</span>
    </button>`;
}

/** بطاقة وحدة مع رأس ملوّن وقائمة دروس (تُملأ لاحقاً بشكل كسول). */
function unitCard(unit) {
  const c = resolveColor(unit.color);
  return `
    <section class="unit-card" style="--unit-color:${c.hex};--unit-tint:${c.tint}">
      <header class="unit-card-head">
        <span class="unit-badge">${ui("unit_label")} ${unit.number}</span>
        <h2 class="unit-card-title">${esc(t(unit.name))}</h2>
      </header>
      <div class="unit-lessons" data-unit="${esc(unit.id)}">
        <p class="unit-loading">…</p>
      </div>
    </section>`;
}

/** يملأ قائمة دروس وحدة بعد تحميل فهرسها. */
async function fillUnitLessons(unit) {
  const container = app().querySelector(`.unit-lessons[data-unit="${unit.id}"]`);
  if (!container) return;

  const data = await loadUnit(unit.id);
  const lessons = (data.lessons || []).sort((a, b) => (a.order || 0) - (b.order || 0));

  if (lessons.length === 0) {
    container.innerHTML = `<p class="unit-empty">${ui("no_lessons_yet")}</p>`;
    return;
  }

  container.innerHTML = lessons.map((l) => lessonRow(unit.id, l)).join("");
  container.querySelectorAll(".lesson-row").forEach((btn) => {
    btn.addEventListener("click", () =>
      go(ROUTES.lesson, btn.dataset.unit, btn.dataset.lesson)
    );
  });
}

export function renderUnits() {
  const ctx = findLevel(getLevelId());

  // مستوى غير معروف → ارجع للبوّابة
  if (!ctx) {
    go(ROUTES.levels);
    return;
  }

  const { level } = ctx;
  const units = level.units || [];
  const cards = units.map(unitCard).join("");

  app().innerHTML = `
    <div class="wrap units-page">
      <button class="back-link" id="backLevels">
        ${svg("arrow", "ic")} ${ui("back_levels")}
      </button>
      <header class="units-head">
        <span class="units-code">${esc(level.code)}</span>
        <h1>${esc(t(level.name))}</h1>
        <p>${units.length} ${ui("units_count")}</p>
      </header>
      <div class="units-list">${cards}</div>
    </div>`;

  app().querySelector("#backLevels")
    .addEventListener("click", () => go(ROUTES.levels));

  // تحميل دروس كل وحدة بالتوازي
  units.forEach((unit) => fillUnitLessons(unit));
}
