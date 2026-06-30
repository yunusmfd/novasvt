/**
 * Nova SVT — المدونة (Blog)
 * ----------------------------------------------------------------------------
 * تعرض قائمة المقالات (أخبار، توجيهات، إعلانات) مع التصنيفات الملوّنة،
 * المثبّتة أولاً ثم الأحدث. وصفحة المقالة المفردة تعرض المحتوى الكامل.
 */

import { app, esc } from "../core/dom.js";
import { t, ui } from "../core/i18n.js";
import { svg } from "../core/icons.js";
import {
  getSortedPosts,
  findPost,
  findCategory,
  resolveColor,
} from "../core/catalog.js";
import { getLang, getPostId } from "../core/state.js";
import { go } from "../core/router.js";
import { ROUTES } from "../core/config.js";

/** يصيغ التاريخ حسب اللغة. */
function fmtDate(iso, lang) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString(lang === "fr" ? "fr-FR" : "ar-MA", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

/** وسم تصنيف ملوّن. */
function categoryTag(catId) {
  const cat = findCategory(catId);
  if (!cat) return "";
  const c = resolveColor(cat.color);
  return `<span class="cat-tag" style="--cat:${c.hex};--cat-tint:${c.tint}">${esc(t(cat.name))}</span>`;
}

/** بطاقة مقالة في القائمة. */
function postCard(post, lang) {
  const pinned = post.pinned
    ? `<span class="pin-badge">${svg("spark", "ic")} ${ui("blog_pinned")}</span>`
    : "";
  return `
    <article class="post-card" data-post="${esc(post.id)}">
      <div class="post-card-top">
        ${categoryTag(post.category)}
        ${pinned}
      </div>
      <h2 class="post-card-title">${esc(t(post.title))}</h2>
      <p class="post-card-excerpt">${esc(t(post.excerpt || { ar: "", fr: "" }))}</p>
      <div class="post-card-foot">
        <span class="post-date">${fmtDate(post.date, lang)}</span>
        <span class="post-more">${ui("blog_read")} ${svg("chevR", "ic")}</span>
      </div>
    </article>`;
}

/** قائمة المقالات. */
export function renderBlog() {
  const lang = getLang();
  const posts = getSortedPosts();

  const body =
    posts.length === 0
      ? `<p class="empty-note">${ui("blog_empty")}</p>`
      : `<div class="post-grid">${posts.map((p) => postCard(p, lang)).join("")}</div>`;

  app().innerHTML = `
    <div class="wrap blog-page">
      <header class="portal-head">
        <h1>${ui("blog_title")}</h1>
        <p>${ui("blog_lead")}</p>
      </header>
      ${body}
    </div>`;

  app().querySelectorAll(".post-card").forEach((card) => {
    card.addEventListener("click", () => go(ROUTES.post, card.dataset.post));
  });
}

/** صفحة المقالة المفردة. */
export function renderPost() {
  const lang = getLang();
  const post = findPost(getPostId());

  if (!post) {
    go(ROUTES.blog);
    return;
  }

  const cat = findCategory(post.category);
  const color = cat ? resolveColor(cat.color) : resolveColor("blue");
  const body = t(post.body || { ar: "", fr: "" });

  app().innerHTML = `
    <article class="post-page" style="--cat:${color.hex};--cat-tint:${color.tint}">
      <div class="wrap wrap-narrow">
        <button class="back-link" id="backBlog">
          ${svg("arrow", "ic")} ${ui("back_blog")}
        </button>
        <header class="post-hero">
          <div class="post-hero-top">
            ${categoryTag(post.category)}
            <span class="post-date">${fmtDate(post.date, lang)}</span>
          </div>
          <h1 class="post-hero-title">${esc(t(post.title))}</h1>
        </header>
        <div class="post-body">${body}</div>
      </div>
    </article>`;

  app().querySelector("#backBlog")
    .addEventListener("click", () => go(ROUTES.blog));
}
