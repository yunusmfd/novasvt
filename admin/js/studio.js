/**
 * Nova SVT — Studio (محرّك استوديو الدروس الهرمي)
 * ----------------------------------------------------------------------------
 * يولّد محتوى متوافقاً مع البنية الجديدة:
 *   - مدخل في unit.json (بيانات الدرس + المرفقات + الاختبار).
 *   - ملفّا محتوى منفصلان: <id>.ar.html و <id>.fr.html.
 *
 * يقرأ data/structure.json لملء قوائم السلك/المستوى/الوحدة (مع اللون).
 * يحفظ المسودة تلقائياً في LocalStorage. يصدّر الملفات الثلاثة (نسخ/تنزيل/ZIP).
 */

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "nova-svt-studio-draft";
const STRUCTURE_URL = "../data/structure.json";

/* ── الحالة ─────────────────────────────────────────────────────────────── */
let structure = null;
let activeEd = "ar";       // المحرّر النشط
let activePrev = "ar";     // لغة المعاينة
let activeExport = "unit"; // تبويب التصدير
let exportFiles = { unit: "", ar: "", fr: "" };
let exportMeta = { unitId: "", lessonId: "" };

/* ════════════════════════════════════════════════════════════════════════
   1) تحميل البنية وملء القوائم
   ════════════════════════════════════════════════════════════════════════ */
async function loadStructure() {
  try {
    const res = await fetch(STRUCTURE_URL);
    structure = await res.json();
  } catch (e) {
    alert("تعذّر تحميل البنية (structure.json). افتح الاستوديو عبر خادم محلي.");
    return;
  }
  fillStages();
  restoreDraft();
}

function fillStages() {
  const sel = $("selStage");
  sel.innerHTML = '<option value="">اختر السلك…</option>';
  for (const stage of structure.stages) {
    sel.insertAdjacentHTML("beforeend", `<option value="${stage.id}">${stage.name.ar}</option>`);
  }
}

function fillLevels(stageId) {
  const sel = $("selLevel");
  const stage = structure.stages.find((s) => s.id === stageId);
  sel.innerHTML = '<option value="">اختر المستوى…</option>';
  sel.disabled = !stage;
  if (!stage) return;
  for (const level of stage.levels) {
    sel.insertAdjacentHTML("beforeend", `<option value="${level.id}">${level.name.ar}</option>`);
  }
}

function fillUnits(stageId, levelId) {
  const sel = $("selUnit");
  const stage = structure.stages.find((s) => s.id === stageId);
  const level = stage?.levels.find((l) => l.id === levelId);
  sel.innerHTML = '<option value="">اختر الوحدة…</option>';
  sel.disabled = !level;
  if (!level) return;
  for (const unit of level.units) {
    sel.insertAdjacentHTML(
      "beforeend",
      `<option value="${unit.id}">الوحدة ${unit.number}: ${unit.name.ar}</option>`
    );
  }
}

/** يجد بيانات الوحدة المختارة (مع اللون والمستوى). */
function currentUnit() {
  const stageId = $("selStage").value;
  const levelId = $("selLevel").value;
  const unitId = $("selUnit").value;
  if (!unitId) return null;
  const stage = structure.stages.find((s) => s.id === stageId);
  const level = stage?.levels.find((l) => l.id === levelId);
  const unit = level?.units.find((u) => u.id === unitId);
  if (!unit) return null;
  return { stage, level, unit, color: structure.unitColors[unit.color] };
}

/** يحدّث شريط معاينة الوحدة (الرقاقة + المسار). */
function updateUnitPreview() {
  const ctx = currentUnit();
  const box = $("unitPreview");
  if (!ctx) { box.hidden = true; return; }
  box.hidden = false;
  $("unitChip").textContent = `${ctx.level.code} • وحدة ${ctx.unit.number}`;
  $("unitChip").style.background = ctx.color.hex;
  $("unitPath").textContent = `data/units/${ctx.unit.id}/`;
  // لون المعاينة
  document.documentElement.style.setProperty("--prev-color", ctx.color.hex);
}

/* ════════════════════════════════════════════════════════════════════════
   2) قوائم التتالي (أحداث)
   ════════════════════════════════════════════════════════════════════════ */
$("selStage").addEventListener("change", (e) => {
  fillLevels(e.target.value);
  fillUnits(e.target.value, "");
  updateUnitPreview();
  saveDraft();
});
$("selLevel").addEventListener("change", (e) => {
  fillUnits($("selStage").value, e.target.value);
  updateUnitPreview();
  saveDraft();
});
$("selUnit").addEventListener("change", () => { updateUnitPreview(); saveDraft(); });

/* ════════════════════════════════════════════════════════════════════════
   3) تبديل ألواح الشريط الجانبي
   ════════════════════════════════════════════════════════════════════════ */
document.querySelectorAll(".side-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".side-item").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.querySelector(`.panel[data-panel="${btn.dataset.panel}"]`).classList.add("active");
  });
});

/* ════════════════════════════════════════════════════════════════════════
   4) المحرّران الغنيّان (عربي/فرنسي)
   ════════════════════════════════════════════════════════════════════════ */
document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    activeEd = btn.dataset.ed;
    document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    $("edAr").classList.toggle("active", activeEd === "ar");
    $("edFr").classList.toggle("active", activeEd === "fr");
    // مزامنة لغة المعاينة مع المحرّر
    setPreviewLang(activeEd);
  });
});

/** المحرّر النشط حالياً. */
const curEditor = () => (activeEd === "ar" ? $("edAr") : $("edFr"));

/* شريط الأدوات */
$("toolbar").addEventListener("click", (e) => {
  const btn = e.target.closest(".tb");
  if (!btn) return;
  e.preventDefault();
  const ed = curEditor();
  ed.focus();

  if (btn.dataset.cmd) {
    const cmd = btn.dataset.cmd;
    if (cmd === "createLink") {
      const url = prompt("رابط URL:");
      if (url) document.execCommand("createLink", false, url);
    } else if (cmd === "formatBlock") {
      document.execCommand("formatBlock", false, btn.dataset.val);
    } else {
      document.execCommand(cmd, false, null);
    }
  } else if (btn.dataset.box) {
    insertNoteBox(ed, btn.dataset.box);
  } else if (btn.dataset.img) {
    const url = prompt("رابط الصورة (URL):");
    if (url) document.execCommand("insertHTML", false, `<img src="${url}" alt="">`);
  }
  syncPreview();
  saveDraft();
});

/** يدرج صندوق ملاحظة ملوّن في المحرّر. */
function insertNoteBox(ed, type) {
  const labels = {
    info: activeEd === "ar" ? "معلومة: " : "Info : ",
    warning: activeEd === "ar" ? "انتبه: " : "Attention : ",
    success: activeEd === "ar" ? "مهم: " : "Important : ",
  };
  const sel = window.getSelection();
  const text = sel && sel.toString() ? sel.toString() : (activeEd === "ar" ? "اكتب الملاحظة هنا" : "Votre note ici");
  const html = `<div class="note-box note-${type}"><strong>${labels[type]}</strong>${text}</div><p><br></p>`;
  document.execCommand("insertHTML", false, html);
}

// تحديث المعاينة عند الكتابة
$("edAr").addEventListener("input", () => { syncPreview(); saveDraft(); });
$("edFr").addEventListener("input", () => { syncPreview(); saveDraft(); });
["titleAr","titleFr","sumAr","sumFr","lessonDuration","lessonId","lessonOrder"].forEach((id) => {
  $(id).addEventListener("input", () => { syncPreview(); saveDraft(); });
});

/* ════════════════════════════════════════════════════════════════════════
   5) المرفقات
   ════════════════════════════════════════════════════════════════════════ */
function addAttachRow(data = {}) {
  const row = document.createElement("div");
  row.className = "attach-row";
  row.innerHTML = `
    <select class="att-type">
      <option value="pdf">PDF</option>
      <option value="word">Word</option>
      <option value="ppt">PowerPoint</option>
    </select>
    <input type="text" class="att-url" placeholder="assets/files/…/fichier.pdf" dir="ltr" />
    <input type="text" class="att-label" placeholder="اسم الملف المعروض (عربي / français)" />
    <button class="attach-del" title="حذف">🗑</button>`;
  if (data.type) row.querySelector(".att-type").value = data.type;
  if (data.url) row.querySelector(".att-url").value = data.url;
  if (data.label) row.querySelector(".att-label").value = data.label;
  row.querySelector(".attach-del").addEventListener("click", () => { row.remove(); saveDraft(); });
  row.querySelectorAll("input,select").forEach((el) => el.addEventListener("input", saveDraft));
  $("attachList").appendChild(row);
}
$("btnAddAttach").addEventListener("click", () => { addAttachRow(); saveDraft(); });

function collectAttachments() {
  const out = [];
  $("attachList").querySelectorAll(".attach-row").forEach((row) => {
    const type = row.querySelector(".att-type").value;
    const url = row.querySelector(".att-url").value.trim();
    const label = row.querySelector(".att-label").value.trim();
    if (url) out.push({ type, url, label: { ar: label, fr: label } });
  });
  return out;
}

/* ════════════════════════════════════════════════════════════════════════
   6) بنّاء الاختبار
   ════════════════════════════════════════════════════════════════════════ */
function addQuestion(data = {}) {
  const idx = $("quizList").children.length;
  const card = document.createElement("div");
  card.className = "q-card";
  card.innerHTML = `
    <div class="q-card-head">
      <span class="q-num">سؤال ${idx + 1}</span>
      <button class="q-del" title="حذف">🗑</button>
    </div>
    <div class="grid-2">
      <div class="field"><label>السؤال (عربي)</label><input type="text" class="q-ar" /></div>
      <div class="field"><label>Question (fr)</label><input type="text" class="q-fr" dir="ltr" /></div>
    </div>
    <p class="q-opt-label">الخيارات — اختر الصحيح بالدائرة:</p>
    ${[0,1,2,3].map((i) => `
      <div class="q-opts">
        <span class="q-correct"><input type="radio" name="correct-${idx}" value="${i}" ${i===0?"checked":""}></span>
        <input type="text" class="q-oar" placeholder="خيار ${i+1} (عربي)" />
        <input type="text" class="q-ofr" placeholder="Option ${i+1} (fr)" dir="ltr" />
      </div>`).join("")}
    <div class="grid-2" style="margin-top:10px">
      <div class="field"><label>الشرح (عربي)</label><input type="text" class="q-ear" /></div>
      <div class="field"><label>Explication (fr)</label><input type="text" class="q-efr" dir="ltr" /></div>
    </div>`;

  // تعبئة من مسودة
  if (data.q) { card.querySelector(".q-ar").value = data.q.ar||""; card.querySelector(".q-fr").value = data.q.fr||""; }
  if (data.options) {
    const oar = card.querySelectorAll(".q-oar"), ofr = card.querySelectorAll(".q-ofr");
    data.options.forEach((o,i) => { if(oar[i]){oar[i].value=o.ar||"";} if(ofr[i]){ofr[i].value=o.fr||"";} });
  }
  if (typeof data.correct === "number") {
    const radio = card.querySelector(`input[name="correct-${idx}"][value="${data.correct}"]`);
    if (radio) radio.checked = true;
  }
  if (data.explain) { card.querySelector(".q-ear").value = data.explain.ar||""; card.querySelector(".q-efr").value = data.explain.fr||""; }

  card.querySelector(".q-del").addEventListener("click", () => { card.remove(); renumberQuestions(); saveDraft(); });
  card.querySelectorAll("input").forEach((el) => el.addEventListener("input", saveDraft));
  $("quizList").appendChild(card);
}
$("btnAddQ").addEventListener("click", () => { addQuestion(); saveDraft(); });

function renumberQuestions() {
  $("quizList").querySelectorAll(".q-card").forEach((c, i) => {
    c.querySelector(".q-num").textContent = `سؤال ${i + 1}`;
  });
}

function collectQuiz() {
  const out = [];
  $("quizList").querySelectorAll(".q-card").forEach((card, idx) => {
    const qar = card.querySelector(".q-ar").value.trim();
    const qfr = card.querySelector(".q-fr").value.trim();
    if (!qar && !qfr) return;
    const oar = [...card.querySelectorAll(".q-oar")].map((e) => e.value.trim());
    const ofr = [...card.querySelectorAll(".q-ofr")].map((e) => e.value.trim());
    const options = oar.map((ar, i) => ({ ar, fr: ofr[i] || "" }));
    const correctEl = card.querySelector(`input[name="correct-${idx}"]:checked`);
    const correct = correctEl ? Number(correctEl.value) : 0;
    out.push({
      q: { ar: qar, fr: qfr },
      options,
      correct,
      explain: {
        ar: card.querySelector(".q-ear").value.trim(),
        fr: card.querySelector(".q-efr").value.trim(),
      },
    });
  });
  return out;
}

/* ════════════════════════════════════════════════════════════════════════
   7) المعاينة الحيّة
   ════════════════════════════════════════════════════════════════════════ */
document.querySelectorAll(".pl-btn").forEach((btn) => {
  btn.addEventListener("click", () => setPreviewLang(btn.dataset.prev));
});
function setPreviewLang(lang) {
  activePrev = lang;
  document.querySelectorAll(".pl-btn").forEach((b) => b.classList.toggle("active", b.dataset.prev === lang));
  syncPreview();
}

function syncPreview() {
  const ctx = currentUnit();
  const lang = activePrev;
  const title = $(lang === "ar" ? "titleAr" : "titleFr").value;
  const sum = $(lang === "ar" ? "sumAr" : "sumFr").value;
  const content = (lang === "ar" ? $("edAr") : $("edFr")).innerHTML;
  const dur = $("lessonDuration").value;
  const host = $("previewScroll");

  if (!title && !content.trim()) {
    host.innerHTML = `<div class="prev-empty">${lang === "ar" ? "ابدأ الكتابة لرؤية المعاينة…" : "Commencez à écrire…"}</div>`;
    return;
  }

  host.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
  const unitLine = ctx ? `${ctx.level.code} • ${lang === "ar" ? "الوحدة" : "Unité"} ${ctx.unit.number}` : "";
  const durLine = dur ? `⏱ ${dur} ${lang === "ar" ? "د" : "min"}` : "";

  host.innerHTML = `
    <div class="prev-hero">
      <span class="prev-hero-unit">${esc(unitLine)}</span>
      <h1 class="prev-hero-title">${esc(title || "—")}</h1>
      <p class="prev-hero-sum">${esc(sum || "")}</p>
      <div class="prev-meta">${durLine ? `<span>${durLine}</span>` : ""}</div>
    </div>
    <div class="prev-content">${content || ""}</div>`;
}

/* ════════════════════════════════════════════════════════════════════════
   8) التصدير — توليد الملفات الثلاثة
   ════════════════════════════════════════════════════════════════════════ */
function buildLessonObject() {
  const ctx = currentUnit();
  const id = $("lessonId").value.trim();

  if (!ctx) { alert("⚠️ اختر موقع الدرس (السلك/المستوى/الوحدة)."); return null; }
  if (!id) { alert("⚠️ أدخل معرّف الدرس (بالإنجليزية)."); return null; }
  if (!/^[a-z0-9-]+$/.test(id)) { alert("⚠️ المعرّف: أحرف إنجليزية صغيرة وأرقام وشُرَط فقط."); return null; }

  const lesson = {
    id,
    order: Number($("lessonOrder").value) || 1,
    duration: Number($("lessonDuration").value) || 0,
    title: { ar: $("titleAr").value.trim(), fr: $("titleFr").value.trim() },
    summary: { ar: $("sumAr").value.trim(), fr: $("sumFr").value.trim() },
    media: {
      video: {
        url: $("videoUrl").value.trim(),
        title: { ar: $("videoTitleAr").value.trim(), fr: $("videoTitleFr").value.trim() },
        length: $("videoLen").value.trim(),
      },
      audio: { url: $("audioUrl").value.trim(), title: { ar: "", fr: "" } },
    },
    attachments: collectAttachments(),
    quiz: collectQuiz(),
  };
  return { lesson, ctx };
}

function buildExport() {
  const built = buildLessonObject();
  if (!built) return false;
  const { lesson, ctx } = built;

  // 1) unit.json (وحدة بدرس واحد — مع تعليق يذكّر بالدمج)
  const unitJson = {
    _comment: `فهرس الوحدة ${ctx.unit.id}. إن وُجد unit.json سابق، ادمج هذا الدرس في مصفوفة lessons بدل الاستبدال.`,
    unitId: ctx.unit.id,
    lessons: [lesson],
  };
  exportFiles.unit = JSON.stringify(unitJson, null, 2);

  // 2+3) ملفّا المحتوى
  const wrap = (lang, body) =>
    `<!-- محتوى الدرس "${lesson.id}" (${lang}). يُحقن داخل قالب المنصة الموحّد. -->\n` + body.trim() + "\n";
  exportFiles.ar = wrap("ar", $("edAr").innerHTML || "<p></p>");
  exportFiles.fr = wrap("fr", $("edFr").innerHTML || "<p></p>");

  exportMeta = { unitId: ctx.unit.id, lessonId: lesson.id };
  return true;
}

function openExportModal() {
  if (!buildExport()) return;
  $("modalPath").textContent =
    `الوجهة: data/units/${exportMeta.unitId}/  →  unit.json + lessons/${exportMeta.lessonId}.ar.html + lessons/${exportMeta.lessonId}.fr.html`;
  setExportTab("unit");
  $("exportModal").hidden = false;
}
$("btnExport").addEventListener("click", openExportModal);
$("modalX").addEventListener("click", () => ($("exportModal").hidden = true));
$("exportModal").addEventListener("click", (e) => { if (e.target === $("exportModal")) $("exportModal").hidden = true; });

document.querySelectorAll(".ex-tab").forEach((tab) => {
  tab.addEventListener("click", () => setExportTab(tab.dataset.ex));
});
function setExportTab(which) {
  activeExport = which;
  document.querySelectorAll(".ex-tab").forEach((t) => t.classList.toggle("active", t.dataset.ex === which));
  $("exportArea").value = exportFiles[which];
}

/* نسخ / تنزيل */
$("btnCopy").addEventListener("click", () => {
  $("exportArea").select();
  document.execCommand("copy");
  flash($("btnCopy"), "✓ نُسخ");
});
$("btnDownloadOne").addEventListener("click", () => {
  const names = { unit: "unit.json", ar: `${exportMeta.lessonId}.ar.html`, fr: `${exportMeta.lessonId}.fr.html` };
  downloadText(names[activeExport], exportFiles[activeExport]);
});
$("btnDownloadAll").addEventListener("click", async () => {
  if (typeof JSZip === "undefined") { alert("مكتبة ZIP غير متاحة دون إنترنت في أول مرة."); return; }
  const zip = new JSZip();
  const base = zip.folder(exportMeta.unitId);
  base.file("unit.json", exportFiles.unit);
  const lessons = base.folder("lessons");
  lessons.file(`${exportMeta.lessonId}.ar.html`, exportFiles.ar);
  lessons.file(`${exportMeta.lessonId}.fr.html`, exportFiles.fr);
  const blob = await zip.generateAsync({ type: "blob" });
  downloadBlob(`${exportMeta.unitId}.zip`, blob);
});

/* ════════════════════════════════════════════════════════════════════════
   9) الحفظ التلقائي (LocalStorage)
   ════════════════════════════════════════════════════════════════════════ */
function saveDraft() {
  const draft = {
    stage: $("selStage").value, level: $("selLevel").value, unit: $("selUnit").value,
    lessonId: $("lessonId").value, order: $("lessonOrder").value, duration: $("lessonDuration").value,
    titleAr: $("titleAr").value, titleFr: $("titleFr").value,
    sumAr: $("sumAr").value, sumFr: $("sumFr").value,
    videoUrl: $("videoUrl").value, videoLen: $("videoLen").value,
    videoTitleAr: $("videoTitleAr").value, videoTitleFr: $("videoTitleFr").value,
    audioUrl: $("audioUrl").value,
    contentAr: $("edAr").innerHTML, contentFr: $("edFr").innerHTML,
    attachments: collectAttachments(),
    quiz: collectQuiz(),
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(draft)); } catch {}
}

function restoreDraft() {
  let draft;
  try { draft = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { return; }
  if (!draft) return;

  // القوائم المتتالية
  if (draft.stage) { $("selStage").value = draft.stage; fillLevels(draft.stage); }
  if (draft.level) { $("selLevel").value = draft.level; fillUnits(draft.stage, draft.level); }
  if (draft.unit)  { $("selUnit").value = draft.unit; }

  const set = (id, v) => { if (v != null) $(id).value = v; };
  set("lessonId", draft.lessonId); set("lessonOrder", draft.order); set("lessonDuration", draft.duration);
  set("titleAr", draft.titleAr); set("titleFr", draft.titleFr);
  set("sumAr", draft.sumAr); set("sumFr", draft.sumFr);
  set("videoUrl", draft.videoUrl); set("videoLen", draft.videoLen);
  set("videoTitleAr", draft.videoTitleAr); set("videoTitleFr", draft.videoTitleFr);
  set("audioUrl", draft.audioUrl);
  if (draft.contentAr) $("edAr").innerHTML = draft.contentAr;
  if (draft.contentFr) $("edFr").innerHTML = draft.contentFr;

  (draft.attachments || []).forEach((a) => addAttachRow({ type: a.type, url: a.url, label: a.label?.ar || "" }));
  (draft.quiz || []).forEach((q) => addQuestion(q));

  updateUnitPreview();
  syncPreview();
}

$("btnSaveDraft").addEventListener("click", () => { saveDraft(); flash($("btnSaveDraft"), "✓ حُفظ"); });
window.addEventListener("beforeunload", saveDraft);

/* ════════════════════════════════════════════════════════════════════════
   أدوات مساعدة
   ════════════════════════════════════════════════════════════════════════ */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}
function downloadText(name, text) {
  downloadBlob(name, new Blob([text], { type: "text/plain;charset=utf-8" }));
}
function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function flash(btn, msg) {
  const old = btn.textContent;
  btn.textContent = msg;
  setTimeout(() => (btn.textContent = old), 1200);
}

/* ── الإقلاع ────────────────────────────────────────────────────────────── */
loadStructure();
