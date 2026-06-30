/**
 * Nova SVT — بوّابة المستويات (Levels Portal)
 * ----------------------------------------------------------------------------
 * الصفحة الأولى للتصفّح الهرمي. تعرض الأسلاك (إعدادي/ثانوي) وداخل كل سلك
 * بطاقات المستويات. النقر على مستوى ينقل إلى صفحة وحداته (#/units/{levelId}).
 */

import { app, esc } from "../core/dom.js";
import { t, ui } from "../core/i18n.js";
import { svg } from "../core/icons.js";
import { getStages } from "../core/catalog.js";
import { go } from "../core/router.js";
import { ROUTES } from "../core/config.js";

/** بطاقة مستوى واحد: الرمز، الاسم، عدد الوحدات. */
function levelCard(level) {
  const unitCount = (level.units || []).length;
  return `
    <button class="level-card" data-level="${esc(level.id)}">
      <span class="level-code">${esc(level.code)}</span>
      <span class="level-name">${esc(t(level.name))}</span>
      <span class="level-meta">${unitCount} ${ui("units_count")}</span>
      <span class="level-go">${ui("view_units")} ${svg("chevR", "ic")}</span>
    </button>`;
}

/** قسم سلك: عنوان السلك + شبكة بطاقات مستوياته. */
function stageSection(stage) {
  const cards = (stage.levels || []).map(levelCard).join("");
  return `
    <section class="stage-section">
      <h2 class="stage-title">${esc(t(stage.name))}</h2>
      <div class="level-grid">${cards}</div>
    </section>`;
}

export function renderLevels() {
  const stages = getStages();
  const sections = stages.map(stageSection).join("");

  app().innerHTML = `
    <div class="wrap portal">
      <header class="portal-head">
        <h1>${ui("levels_title")}</h1>
        <p>${ui("levels_lead")}</p>
      </header>
      ${sections}
    </div>`;

  // ربط النقر على البطاقات
  app().querySelectorAll(".level-card").forEach((btn) => {
    btn.addEventListener("click", () => go(ROUTES.units, btn.dataset.level));
  });
}
