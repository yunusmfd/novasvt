/**
 * Nova SVT — الصفحة الرئيسية (Home)
 * ----------------------------------------------------------------------------
 * واجهة ترحيبية + عرض لما تقدّمه المنصة + مجالا الحياة/الأرض + وحدات مختارة
 * + شريط دعائي. التنقّل عبر روابط hash يلتقطها الموجّه. الأرقام تُحسب من
 * البنية الهرمية المحمّلة (catalog).
 */

import { t, ui } from "../core/i18n.js";
import { svg, FIGURES, specStyle } from "../core/icons.js";
import { getStages, getAllLevels, resolveColor } from "../core/catalog.js";
import { app, esc } from "../core/dom.js";

/** بطاقات المميّزات: [أيقونة, مفتاح العنوان, مفتاح الوصف, لون الطيف]. */
const FEATURES = [
  ["video", "feat1_t", "feat1_d", "--spec-green"],
  ["layers", "feat2_t", "feat2_d", "--spec-teal"],
  ["quiz", "feat3_t", "feat3_d", "--spec-violet"],
  ["download", "feat4_t", "feat4_d", "--spec-gold"],
];

/** شارات الشريط الدعائي: [أيقونة, مفتاح النص]. */
const BADGES = [
  ["free", "band_free"],
  ["shield", "band_nosignup"],
  ["globe", "band_bilingual"],
  ["device", "band_device"],
];

/** يجمع كل الوحدات من كل المستويات (مسطّحة) لاختيار مميّزة منها. */
function allUnits() {
  const out = [];
  for (const stage of getStages()) {
    for (const level of stage.levels || []) {
      for (const unit of level.units || []) {
        out.push({ unit, level });
      }
    }
  }
  return out;
}

/** بطاقة وحدة مميّزة على الصفحة الرئيسية. */
function featuredUnitCard({ unit, level }) {
  const c = resolveColor(unit.color);
  return `
    <a class="home-unit-card" href="#/units/${esc(level.id)}"
       style="--unit-color:${c.hex};--unit-tint:${c.tint}">
      <span class="home-unit-badge">${esc(level.code)} • ${ui("unit_label")} ${unit.number}</span>
      <h3 class="home-unit-title">${esc(t(unit.name))}</h3>
      <span class="home-unit-link">${ui("open_lesson")} ${svg("chevR", "ic")}</span>
    </a>`;
}

export function renderHome() {
  const levelCount = getAllLevels().length;
  const units = allUnits();
  const unitCount = units.length;

  // وحدات مميّزة: من بدايات الأسلاك المختلفة لتنويع الألوان
  const featured = [units[0], units[6], units[units.length - 1]].filter(Boolean);

  app().innerHTML = `
  <section class="hero">
    <div class="hero-dots"></div>
    <div class="hero-glow"></div>
    <div class="hero-strata"></div>
    <div class="wrap hero-inner">
      <div class="hero-badge anim-up"><span class="dot"></span>${ui("hero_badge")}</div>
      <h1 class="anim-up d1">${ui("hero_t1")} <span class="grad">${ui("hero_t2")}</span></h1>
      <p class="lead anim-up d2">${ui("hero_lead")}</p>
      <div class="hero-cta anim-up d3">
        <a class="btn btn-primary" href="#/levels">${ui("hero_cta1")} ${svg("arrow")}</a>
        <a class="btn btn-dark" href="#/levels">${ui("hero_cta2")}</a>
      </div>
      <div class="hero-stats anim-up d4">
        <div class="stat"><span class="num">${levelCount}</span><span class="lbl">${ui("stat_levels")}</span></div>
        <div class="stat"><span class="num">${unitCount}</span><span class="lbl">${ui("units_count")}</span></div>
        <div class="stat"><span class="num">100%</span><span class="lbl">${ui("stat_free")}</span></div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head">
        <span class="eyebrow">${ui("feat_eyebrow")}</span>
        <h2>${ui("feat_title")}</h2>
      </div>
      <div class="feature-grid">
        ${FEATURES.map(
          ([icon, title, desc, spec]) => `
        <div class="feature">
          <div class="ico" style="${specStyle(spec)}">${svg(icon)}</div>
          <h3>${ui(title)}</h3>
          <p>${ui(desc)}</p>
        </div>`
        ).join("")}
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="section-head">
        <span class="eyebrow">${ui("dual_eyebrow")}</span>
        <h2>${ui("dual_title")}</h2>
      </div>
      <div class="dual">
        <a class="dual-card dual-bio" href="#/units/1ac">
          <div class="dual-art">${FIGURES.cell}</div>
          <span class="dual-tag">${ui("dual_bio_tag")}</span>
          <h3>${ui("dual_bio_t")}</h3>
          <p>${ui("dual_bio_d")}</p>
          <span class="dual-link">${ui("dual_explore")} ${svg("arrow")}</span>
        </a>
        <a class="dual-card dual-geo" href="#/units/2bac">
          <div class="dual-art">${FIGURES.tecto}</div>
          <span class="dual-tag">${ui("dual_geo_tag")}</span>
          <h3>${ui("dual_geo_t")}</h3>
          <p>${ui("dual_geo_d")}</p>
          <span class="dual-link">${ui("dual_explore")} ${svg("arrow")}</span>
        </a>
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="lessons-top">
        <div>
          <span class="eyebrow">${ui("feat_lessons_eyebrow")}</span>
          <h2 style="margin-top:10px">${ui("feat_lessons_title")}</h2>
        </div>
        <a class="btn btn-ghost" href="#/levels">${ui("feat_lessons_all")} ${svg("arrow")}</a>
      </div>
      <div class="home-unit-grid">
        ${featured.map(featuredUnitCard).join("")}
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:0">
    <div class="wrap">
      <div class="band">
        <div class="hero-dots"></div>
        <div class="band-text">
          <h2>${ui("band_t")}</h2>
          <p>${ui("band_d")}</p>
        </div>
        <div class="badges">
          ${BADGES.map(([icon, key]) => `<span class="badge-pill">${svg(icon)}${ui(key)}</span>`).join("")}
        </div>
      </div>
    </div>
  </section>`;
}
