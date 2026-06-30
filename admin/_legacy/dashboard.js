/**
 * Nova SVT — Dashboard JavaScript
 * محرّر نصوص غني مع RTL/LTR، تنسيقات متقدمة، معاينة حية
 */

// ════════════════════════════════════════════════════════════════════════════
// 1️⃣ متغيّرات عامة
// ════════════════════════════════════════════════════════════════════════════

const sections = document.querySelectorAll('.section-content');
const navItems = document.querySelectorAll('.nav-item');
const editorTabs = document.querySelectorAll('.tab-btn');
const langEditors = document.querySelectorAll('.lang-editor');
const toolButtons = document.querySelectorAll('.tool-btn');
const richEditors = document.querySelectorAll('.rich-editor');

const exportModal = document.getElementById('exportModal');
const jsonOutput = document.getElementById('jsonOutput');

const STORAGE_KEY = 'nova-svt-dashboard-draft';

// ════════════════════════════════════════════════════════════════════════════
// 2️⃣ التنقل بين الأقسام
// ════════════════════════════════════════════════════════════════════════════

navItems.forEach((item) => {
  item.addEventListener('click', () => {
    const sectionName = item.dataset.section;
    
    // إزالة active من الكل
    navItems.forEach(i => i.classList.remove('active'));
    sections.forEach(s => s.classList.remove('active'));
    
    // إضافة active للمختار
    item.classList.add('active');
    document.querySelector(`.section-content[data-section="${sectionName}"]`).classList.add('active');
    
    // تحديث العنوان
    const titles = {
      lesson: 'تحرير الدرس',
      levels: 'إدارة المستويات',
      quiz: 'محرّر الاختبارات'
    };
    document.getElementById('sectionTitle').textContent = titles[sectionName];
  });
});

// ════════════════════════════════════════════════════════════════════════════
// 3️⃣ تبويبات اللغة (عربي/فرنسي)
// ════════════════════════════════════════════════════════════════════════════

editorTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const lang = tab.dataset.lang;
    
    // إزالة active
    editorTabs.forEach(t => t.classList.remove('active'));
    langEditors.forEach(e => e.classList.remove('active'));
    
    // إضافة active
    tab.classList.add('active');
    document.querySelector(`.lang-editor[data-lang="${lang}"]`).classList.add('active');
    
    // تحديث المعاينة
    updatePreview();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// 4️⃣ محرّر النصوص الغني (Rich Editor)
// ════════════════════════════════════════════════════════════════════════════

function applyFormatting(command, value = null) {
  document.execCommand(command, false, value);
}

toolButtons.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    const tool = btn.dataset.tool;
    const editor = document.activeElement;
    
    if (!editor.classList.contains('rich-editor')) {
      console.warn('لا يوجد محرّر نصوص نشط');
      return;
    }
    
    // حفظ الـ selection
    const selection = window.getSelection();
    const range = selection.rangeCount > 0 ? selection.getRangeAt(0) : null;
    
    switch (tool) {
      case 'h1':
        applyFormatting('formatBlock', '<h1>');
        break;
      case 'h2':
        applyFormatting('formatBlock', '<h2>');
        break;
      case 'h3':
        applyFormatting('formatBlock', '<h3>');
        break;
      case 'bold':
        applyFormatting('bold');
        btn.classList.toggle('active');
        break;
      case 'italic':
        applyFormatting('italic');
        btn.classList.toggle('active');
        break;
      case 'underline':
        applyFormatting('underline');
        btn.classList.toggle('active');
        break;
      case 'ul':
        applyFormatting('insertUnorderedList');
        break;
      case 'ol':
        applyFormatting('insertOrderedList');
        break;
      case 'blockquote':
        applyFormatting('formatBlock', '<blockquote>');
        break;
      case 'code':
        applyFormatting('formatBlock', '<pre>');
        break;
      case 'highlight':
        if (selection && range) {
          const span = document.createElement('div');
          span.className = 'highlight-box';
          span.textContent = selection.toString() || 'نص مُطار';
          editor.appendChild(span);
        }
        break;
      case 'link':
        const url = prompt('أدخل رابط URL:');
        if (url) {
          applyFormatting('createLink', url);
        }
        break;
    }
    
    editor.focus();
    updatePreview();
  });
});

// حفظ تلقائي عند الكتابة
richEditors.forEach((editor) => {
  editor.addEventListener('input', () => {
    saveDraft();
    updatePreview();
  });
});

// ════════════════════════════════════════════════════════════════════════════
// 5️⃣ المعاينة الحية
// ════════════════════════════════════════════════════════════════════════════

function updatePreview() {
  const activeTab = document.querySelector('.tab-btn.active');
  const lang = activeTab.dataset.lang;
  
  const titleId = lang === 'ar' ? 'titleAr' : 'titleFr';
  const editorId = lang === 'ar' ? 'editorAr' : 'editorFr';
  const descId = lang === 'ar' ? 'descAr' : 'descFr';
  
  const title = document.getElementById(titleId).value;
  const content = document.getElementById(editorId).innerHTML;
  const desc = document.getElementById(descId).value;
  
  const preview = document.getElementById('livePreview');
  
  if (!title && !content && !desc) {
    preview.innerHTML = '<div class="preview-placeholder">👈 ابدأ بالكتابة</div>';
    return;
  }
  
  let html = '';
  
  if (title) {
    html += `<h1 style="font-size: 28px; margin-bottom: 16px; font-weight: 700;">${title}</h1>`;
  }
  
  if (desc) {
    html += `<p style="color: #666; margin-bottom: 20px; font-size: 15px;">${desc}</p>`;
  }
  
  if (content) {
    html += `<div style="line-height: 1.8; color: #333;">${content}</div>`;
  }
  
  preview.innerHTML = html;
}

// ════════════════════════════════════════════════════════════════════════════
// 6️⃣ LocalStorage (حفظ ومستعادة)
// ════════════════════════════════════════════════════════════════════════════

function saveDraft() {
  const data = {
    // البيانات الأساسية
    lessonId: document.getElementById('lessonId').value,
    lessonLevel: document.getElementById('lessonLevel').value,
    lessonBranch: document.getElementById('lessonBranch').value,
    lessonDuration: document.getElementById('lessonDuration').value,
    lessonFig: document.getElementById('lessonFig').value,
    
    // عربي
    unitAr: document.getElementById('unitAr').value,
    titleAr: document.getElementById('titleAr').value,
    descAr: document.getElementById('descAr').value,
    videoTitleAr: document.getElementById('videoTitleAr').value,
    videoLengthAr: document.getElementById('videoLengthAr').value,
    contentAr: document.getElementById('editorAr').innerHTML,
    
    // فرنسي
    unitFr: document.getElementById('unitFr').value,
    titleFr: document.getElementById('titleFr').value,
    descFr: document.getElementById('descFr').value,
    videoTitleFr: document.getElementById('videoTitleFr').value,
    videoLengthFr: document.getElementById('videoLengthFr').value,
    contentFr: document.getElementById('editorFr').innerHTML,
  };
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function restoreDraft() {
  const draft = localStorage.getItem(STORAGE_KEY);
  if (!draft) return;
  
  try {
    const data = JSON.parse(draft);
    
    document.getElementById('lessonId').value = data.lessonId || '';
    document.getElementById('lessonLevel').value = data.lessonLevel || '';
    document.getElementById('lessonBranch').value = data.lessonBranch || '';
    document.getElementById('lessonDuration').value = data.lessonDuration || '';
    document.getElementById('lessonFig').value = data.lessonFig || '';
    
    document.getElementById('unitAr').value = data.unitAr || '';
    document.getElementById('titleAr').value = data.titleAr || '';
    document.getElementById('descAr').value = data.descAr || '';
    document.getElementById('videoTitleAr').value = data.videoTitleAr || '';
    document.getElementById('videoLengthAr').value = data.videoLengthAr || '';
    document.getElementById('editorAr').innerHTML = data.contentAr || '';
    
    document.getElementById('unitFr').value = data.unitFr || '';
    document.getElementById('titleFr').value = data.titleFr || '';
    document.getElementById('descFr').value = data.descFr || '';
    document.getElementById('videoTitleFr').value = data.videoTitleFr || '';
    document.getElementById('videoLengthFr').value = data.videoLengthFr || '';
    document.getElementById('editorFr').innerHTML = data.contentFr || '';
  } catch (e) {
    console.error('خطأ في استعادة المسودة:', e);
  }
}

// حفظ تلقائي عند كل تغيير
document.addEventListener('input', () => {
  saveDraft();
});

// ════════════════════════════════════════════════════════════════════════════
// 7️⃣ التصدير والنشر
// ════════════════════════════════════════════════════════════════════════════

function buildJSON() {
  const lessonId = document.getElementById('lessonId').value.trim();
  const level = document.getElementById('lessonLevel').value;
  const branch = document.getElementById('lessonBranch').value;
  const fig = document.getElementById('lessonFig').value;
  const duration = parseInt(document.getElementById('lessonDuration').value) || 0;
  
  if (!lessonId || !level || !branch || !fig || !duration) {
    alert('⚠️ يرجى ملء جميع الحقول المطلوبة');
    return null;
  }
  
  const lesson = {
    id: lessonId,
    level: level,
    branch: branch,
    fig: fig,
    duration: duration,
    unit: {
      ar: document.getElementById('unitAr').value,
      fr: document.getElementById('unitFr').value
    },
    title: {
      ar: document.getElementById('titleAr').value,
      fr: document.getElementById('titleFr').value
    },
    desc: {
      ar: document.getElementById('descAr').value,
      fr: document.getElementById('descFr').value
    },
    video: {
      title: {
        ar: document.getElementById('videoTitleAr').value,
        fr: document.getElementById('videoTitleFr').value
      },
      length: document.getElementById('videoLengthAr').value
    },
    intro: [
      {
        ar: document.getElementById('editorAr').innerHTML,
        fr: document.getElementById('editorFr').innerHTML
      }
    ],
    figs: [],
    quiz: []
  };
  
  return lesson;
}

function showExportModal() {
  const lesson = buildJSON();
  if (!lesson) return;
  
  const json = JSON.stringify(lesson, null, 2);
  jsonOutput.value = json;
  exportModal.style.display = 'flex';
}

function closeExportModal() {
  exportModal.style.display = 'none';
}

document.getElementById('publishBtn').addEventListener('click', showExportModal);
document.getElementById('saveDraftBtn').addEventListener('click', () => {
  saveDraft();
  alert('✅ تم حفظ المسودة بنجاح!');
});

document.getElementById('copyJsonBtn').addEventListener('click', () => {
  jsonOutput.select();
  document.execCommand('copy');
  alert('✅ تم نسخ JSON!');
});

document.getElementById('downloadJsonBtn').addEventListener('click', () => {
  const lesson = buildJSON();
  if (!lesson) return;
  
  const filename = `${lesson.id}.json`;
  const json = JSON.stringify(lesson, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById('closeExportBtn').addEventListener('click', closeExportModal);
document.querySelector('.modal-close').addEventListener('click', closeExportModal);

// ════════════════════════════════════════════════════════════════════════════
// 8️⃣ إدارة المستويات
// ════════════════════════════════════════════════════════════════════════════

const levelsList = [];

document.getElementById('addLevelBtn').addEventListener('click', () => {
  const levelId = document.getElementById('levelId').value.trim();
  const stage = document.getElementById('levelStage').value;
  const code = document.getElementById('levelCode').value.trim();
  const nameAr = document.getElementById('levelNameAr').value.trim();
  const nameFr = document.getElementById('levelNameFr').value.trim();
  
  if (!levelId || !stage || !code || !nameAr || !nameFr) {
    alert('⚠️ يرجى ملء جميع الحقول');
    return;
  }
  
  const level = { id: levelId, stage, code, name: { ar: nameAr, fr: nameFr } };
  levelsList.push(level);
  
  renderLevelsList();
  
  document.getElementById('levelForm').reset();
});

function renderLevelsList() {
  const container = document.getElementById('levelsList');
  container.innerHTML = '<h4>المستويات المضافة</h4>';
  
  levelsList.forEach((level, idx) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div>
        <div class="item-title">${level.name.ar}</div>
        <div class="item-meta">${level.code} — ${level.id}</div>
      </div>
      <button class="btn btn-small btn-danger" onclick="deleteLevelAt(${idx})">🗑️</button>
    `;
    container.appendChild(div);
  });
}

function deleteLevelAt(idx) {
  levelsList.splice(idx, 1);
  renderLevelsList();
}

// ════════════════════════════════════════════════════════════════════════════
// 9️⃣ إدارة الاختبارات
// ════════════════════════════════════════════════════════════════════════════

const questionsList = [];

document.getElementById('addQuestionBtn').addEventListener('click', () => {
  const questionAr = document.getElementById('questionAr').value.trim();
  const questionFr = document.getElementById('questionFr').value.trim();
  const correctOption = document.getElementById('correctOption').value;
  const explainAr = document.getElementById('explainAr').value.trim();
  const explainFr = document.getElementById('explainFr').value.trim();
  
  if (!questionAr || !questionFr || !correctOption || !explainAr || !explainFr) {
    alert('⚠️ يرجى ملء جميع الحقول');
    return;
  }
  
  const options = [
    { ar: document.querySelector('[data-option="0-ar"]').value, fr: document.querySelector('[data-option="0-fr"]').value },
    { ar: document.querySelector('[data-option="1-ar"]').value, fr: document.querySelector('[data-option="1-fr"]').value },
    { ar: document.querySelector('[data-option="2-ar"]').value, fr: document.querySelector('[data-option="2-fr"]').value },
    { ar: document.querySelector('[data-option="3-ar"]').value, fr: document.querySelector('[data-option="3-fr"]').value }
  ];
  
  const question = {
    q: { ar: questionAr, fr: questionFr },
    options: options,
    correct: parseInt(correctOption),
    explain: { ar: explainAr, fr: explainFr }
  };
  
  questionsList.push(question);
  renderQuestionsList();
  document.getElementById('quizForm').reset();
});

function renderQuestionsList() {
  const container = document.getElementById('questionsList');
  container.innerHTML = '<h4>الأسئلة المضافة</h4>';
  
  questionsList.forEach((q, idx) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div>
        <div class="item-title">${q.q.ar}</div>
        <div class="item-meta">الإجابة الصحيحة: ${q.options[q.correct].ar}</div>
      </div>
      <button class="btn btn-small btn-danger" onclick="deleteQuestionAt(${idx})">🗑️</button>
    `;
    container.appendChild(div);
  });
}

function deleteQuestionAt(idx) {
  questionsList.splice(idx, 1);
  renderQuestionsList();
}

// ════════════════════════════════════════════════════════════════════════════
// 🔟 التهيئة عند التحميل
// ════════════════════════════════════════════════════════════════════════════

window.addEventListener('load', () => {
  restoreDraft();
  updatePreview();
});

// حفظ تلقائي قبل الإغلاق
window.addEventListener('beforeunload', () => {
  saveDraft();
});
