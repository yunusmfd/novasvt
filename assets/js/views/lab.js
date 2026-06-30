/**
 * Nova SVT — المختبر الافتراضي (Lab)
 * ----------------------------------------------------------------------------
 * معرض تجارب علمية متعدّدة الأنواع: فيديو، رسم متحرك، أو صفحة تفاعلية مضمّنة.
 * تُحمَّل التجارب من data/labs/experiments.json. كل تجربة لها لون وبطاقة، وعند
 * فتحها يُعرض محتواها (iframe/فيديو) داخل لوحة، أو رسالة "قريباً" إن لم يُربط بعد.
 */

import { t, ui } from "../core/i18n.js";
import { svg } from "../core/icons.js";
import { app, esc } from "../core/dom.js";
import {
  getExperiments,
  findExperimentType,
  resolveColor,
} from "../core/catalog.js";

/** بطاقة تجربة في المعرض. */
function expCard(exp) {
  const type = findExperimentType(exp.type);
  const c = resolveColor(exp.color);
  const typeName = type ? t(type.name) : "";
  const typeIcon = type ? type.icon : "flask";
  const dur = exp.duration
    ? `<span class="exp-dur">${svg("clock", "ic")} ${esc(exp.duration)}</span>`
    : "";

  return `
    <article class="exp-card" data-exp="${esc(exp.id)}" style="--exp:${c.hex};--exp-tint:${c.tint}">
      <div class="exp-card-media">
        <span class="exp-type">${svg(typeIcon, "ic")} ${esc(typeName)}</span>
        <span class="exp-play">${svg("play", "ic")}</span>
      </div>
      <div class="exp-card-body">
        <h2 class="exp-title">${esc(t(exp.title))}</h2>
        <p class="exp-desc">${esc(t(exp.description || { ar: "", fr: "" }))}</p>
        <div class="exp-foot">${dur}<span class="exp-open">${ui("lab_open")} ${svg("chevR", "ic")}</span></div>
      </div>
    </article>`;
}

/** يبني محتوى التجربة المضمّن حسب نوع الـ embed. */
function embedHtml(exp) {
  const embed = exp.embed || {};
  const url = (embed.url || "").trim();
  const title = esc(t(exp.title));

  if (!url) {
    return `<div class="media-placeholder lg">${svg("flask", "ic")}<p>${ui("lab_soon")}</p></div>`;
  }
  if (embed.kind === "video") {
    return `<div class="video-frame"><video controls ${embed.poster ? `poster="${esc(embed.poster)}"` : ""} src="${esc(url)}"></video></div>`;
  }
  // iframe (animation / interactive)
  return `<div class="video-frame"><iframe src="${esc(url)}" title="${title}" loading="lazy" allowfullscreen></iframe></div>`;
}

/** يفتح تجربة في لوحة منبثقة داخل الصفحة. */
function openExperiment(exp) {
  const panel = document.getElementById("expPanel");
  if (!panel) return;
  const c = resolveColor(exp.color);
  panel.style.setProperty("--exp", c.hex);
  panel.style.setProperty("--exp-tint", c.tint);
  panel.innerHTML = `
    <div class="exp-viewer">
      <div class="exp-viewer-head">
        <h2>${esc(t(exp.title))}</h2>
        <button class="exp-close" id="expClose">${svg("close", "ic")}</button>
      </div>
      <p class="exp-viewer-desc">${esc(t(exp.description || { ar: "", fr: "" }))}</p>
      ${embedHtml(exp)}
    </div>`;
  panel.hidden = false;
  panel.scrollIntoView({ behavior: "smooth", block: "start" });

  document.getElementById("expClose")?.addEventListener("click", () => {
    panel.hidden = true;
    panel.innerHTML = "";
  });
}

export function renderLab() {
  const experiments = getExperiments();

  const body =
    experiments.length === 0
      ? `<p class="empty-note">${ui("lab_empty")}</p>`
      : `<div class="exp-grid">${experiments.map(expCard).join("")}</div>`;

  app().innerHTML = `
    <div class="wrap lab-page">
      <header class="portal-head">
        <h1>${ui("lab_title")}</h1>
        <p>${ui("lab_lead")}</p>
      </header>
      <div id="expPanel" hidden></div>
      ${body}
    </div>`;

  app().querySelectorAll(".exp-card").forEach((card) => {
    card.addEventListener("click", () => {
      const exp = experiments.find((e) => e.id === card.dataset.exp);
      if (exp) openExperiment(exp);
    });
  });
}
