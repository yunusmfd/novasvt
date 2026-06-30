/**
 * Nova SVT — PWA Admin Panel
 * محرّر الدروس + إدارة المستويات + محرّر الاختبار
 */

// ════════════════════════════════════════════════════════════════════════════
// ① تهيئة Quill
// ════════════════════════════════════════════════════════════════════════════

const quill = new Quill('#editor', {
  theme: 'snow',
  modules: {
    toolbar: [
      [{ 'header': [1, 2, 3, false] }],
      ['bold', 'italic', 'underline'],
      ['blockquote', 'code-block'],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['link', 'image', 'video'],
      ['clean']
    ]
  },
  placeholder: 'اكتب محتوى الدرس...'
});

// ════════════════════════════════════════════════════════════════════════════
// ② عناصر DOM
// ════════════════════════════════════════════════════════════════════════════

// التبويبات الرئيسية
const mainTabs = document.querySelectorAll('.main-tab');
const tabContents = document.querySelectorAll('.tab-content');

// تبويب الدرس
const lessonForm = document.getElementById('lessonForm');
const previewContent = document.getElementById('previewContent');
const langTabsInner = document.querySelectorAll('.lang-tab-inner');
const langContentsInner = document.querySelectorAll('.lang-content-inner');

// تبويب المستويات
const levelForm = document.getElementById('levelForm');
const levelsList = document.getElementById('levelsList');

// تبويب الاختبار
const quizForm = document.getElementById('quizForm');
const questionsList = document.getElementById('questionsList');

// Modal
const exportModal = document.getElementById('exportModal');
const jsonOutput = document.getElementById('jsonOutput');

// ════════════════════════════════════════════════════════════════════════════
// ③ إدارة التبويبات الرئيسية
// ════════════════════════════════════════════════════════════════════════════

mainTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const tabName = tab.dataset.tab;

    // إزالة active من كل العناصر
    mainTabs.forEach(t => t.classList.remove('active'));
    tabContents.forEach(c => c.classList.remove('active'));

    // إضافة active للعنصر المختار
    tab.classList.add('active');
    document.querySelector(`.tab-content[data-tab="${tabName}"]`).classList.add('active');
  });
});

// ════════════════════════════════════════════════════════════════════════════
// ④ إدارة اللغات (داخل الدرس)
// ════════════════════════════════════════════════════════════════════════════

langTabsInner.forEach(tab => {
  tab.addEventListener('click', (e) => {
    e.preventDefault();
    const lang = tab.dataset.lang;

    langTabsInner.forEach(t => t.classList.remove('active'));
    langContentsInner.forEach(c => c.classList.remove('active'));

    tab.classList.add('active');
    document.querySelector(`.lang-content-inner[data-lang="${lang}"]`).classList.add('active');
  });
});

// تفعيل اللغة الأولى تلقائياً
langTabsInner[0].classList.add('active');
langContentsInner[0].classList.add('active');

// ════════════════════════════════════════════════════════════════════════════
// ⑤ LocalStorage: حفظ واستعادة
// ════════════════════════════════════════════════════════════════════════════

const STORAGE_KEYS = {
  lesson: 'nova-svt-admin-lesson',
  levels: 'nova-svt-admin-levels',
  quiz: 'nova-svt-admin-quiz'
};

function saveLessonDraft() {
  const data = {
    lessonId: document.getElementById('lessonId').value,
    lessonLevel: document.getElementById('lessonLevel').value,
    lessonBranch: document.getElementById('lessonBranch').value,
    lessonFig: document.getElementById('lessonFig').value,
    lessonDuration: document.getElementById('lessonDuration').value,
    unitAr: document.getElementById('unitAr').value,
    titleAr: document.getElementById('titleAr').value,
    descAr: document.getElementById('descAr').value,
    videoTitleAr: document.getElementById('videoTitleAr').value,
    videoLengthAr: document.getElementById('videoLengthAr').value,
    unitFr: document.getElementById('unitFr').value,
    titleFr: document.getElementById('titleFr').value,
    descFr: document.getElementById('descFr').value,
    videoTitleFr: document.getElementById('videoTitleFr').value,
    videoLengthFr: document.getElementById('videoLengthFr').value,
    content: quill.getContents()
  };
  localStorage.setItem(STORAGE_KEYS.lesson, JSON.stringify(data));
}

function restoreLessonDraft() {
  const draft = localStorage.getItem(STORAGE_KEYS.lesson);
  if (!draft) return;

  try {
    const data = JSON.parse(draft);
    document.getElementById('lessonId').value = data.lessonId || '';
    document.getElementById('lessonLevel').value = data.lessonLevel || '';
    document.getElementById('lessonBranch').value = data.lessonBranch || '';
    document.getElementById('lessonFig').value = data.lessonFig || '';
    document.getElementById('lessonDuration').value = data.lessonDuration || '';
    document.getElementById('unitAr').value = data.unitAr || '';
    document.getElementById('titleAr').value = data.titleAr || '';
    document.getElementById('descAr').value = data.descAr || '';
    document.getElementById('videoTitleAr').value = data.videoTitleAr || '';
    document.getElementById('videoLengthAr').value = data.videoLengthAr || '';
    document.getElementById('unitFr').value = data.unitFr || '';
    document.getElementById('titleFr').value = data.titleFr || '';
    document.getElementById('descFr').value = data.descFr || '';
    document.getElementById('videoTitleFr').value = data.videoTitleFr || '';
    document.getElementById('videoLengthFr').value = data.videoLengthFr || '';
    if (data.content) quill.setContents(data.content);
  } catch (e) {
    console.error('خطأ في استعادة الدرس:', e);
  }
}

// ════════════════════════════════════════════════════════════════════════════
// ⑥ معاينة فورية
// ════════════════════════════════════════════════════════════════════════════

function updatePreview() {
  const title = document.getElementById('titleAr').value || document.getElementById('titleFr').value;
  if (!title) {
    previewContent.innerHTML = '<div class="preview-placeholder">👈 ابدأ بالكتابة</div>';
    return;
  }

  const html = `
    <div class="preview-lesson" style="padding: 12px; font-size: 13px;">
      <div style="color: #52b788; font-weight: 600; margin-bottom: 8px;">
        ${document.getElementById('unitAr').value || ''}
      </div>
      <h2 style="margin-bottom: 8px; font-size: 16px; font-weight: 700;">
        ${title}
      </h2>
      <p style="color: #6e817a; margin-bottom: 12px; font-size: 12px;">
        ${document.getElementById('descAr').value || ''}
      </p>
      <div style="background: #f5f7f6; padding: 8px; border-radius: 6px; margin-bottom: 12px; font-size: 12px;">
        📹 ${document.getElementById('videoTitleAr').value || ''} (${document.getElementById('videoLengthAr').value || '00:00'})
      </div>
    </div>
  `;

  previewContent.innerHTML = html;
}

// ════════════════════════════════════════════════════════════════════════════
// ⑦ إدارة المستويات
// ════════════════════════════════════════════════════════════════════════════

class LevelManager {
  constructor() {
    this.levels = this.loadLevels();
    this.render();
  }

  loadLevels() {
    const stored = localStorage.getItem(STORAGE_KEYS.levels);
    return stored ? JSON.parse(stored) : [];
  }

  saveLevels() {
    localStorage.setItem(STORAGE_KEYS.levels, JSON.stringify(this.levels));
  }

  add(level) {
    if (this.levels.some(l => l.id === level.id)) {
      alert('❌ معرّف المستوى موجود بالفعل!');
      return false;
    }
    this.levels.push(level);
    this.saveLevels();
    this.render();
    levelForm.reset();
    return true;
  }

  delete(id) {
    this.levels = this.levels.filter(l => l.id !== id);
    this.saveLevels();
    this.render();
  }

  render() {
    levelsList.innerHTML = this.levels.map(level => `
      <div class="item-card">
        <div>
          <strong>${level.code}</strong>
          ${level.name.ar} / ${level.name.fr}
        </div>
        <div class="item-actions">
          <button class="item-btn" onclick="levelManager.delete('${level.id}')">🗑️</button>
        </div>
      </div>
    `).join('');
  }

  export() {
    return this.levels;
  }
}

const levelManager = new LevelManager();

document.getElementById('addLevel').addEventListener('click', (e) => {
  e.preventDefault();
  levelManager.add({
    id: document.getElementById('levelId').value,
    stage: document.getElementById('levelStage').value,
    code: document.getElementById('levelCode').value,
    name: {
      ar: document.getElementById('levelNameAr').value,
      fr: document.getElementById('levelNameFr').value
    }
  });
});

// ════════════════════════════════════════════════════════════════════════════
// ⑧ إدارة الاختبار
// ════════════════════════════════════════════════════════════════════════════

class QuizManager {
  constructor() {
    this.questions = this.loadQuestions();
    this.render();
  }

  loadQuestions() {
    const stored = localStorage.getItem(STORAGE_KEYS.quiz);
    return stored ? JSON.parse(stored) : [];
  }

  saveQuestions() {
    localStorage.setItem(STORAGE_KEYS.quiz, JSON.stringify(this.questions));
  }

  add(question) {
    this.questions.push(question);
    this.saveQuestions();
    this.render();
    quizForm.reset();
  }

  delete(index) {
    this.questions.splice(index, 1);
    this.saveQuestions();
    this.render();
  }

  render() {
    questionsList.innerHTML = this.questions.map((q, i) => `
      <div class="item-card">
        <div>
          <strong>${q.q.ar}</strong>
          <div style="font-size: 11px; color: #6e817a; margin-top: 4px;">
            ✅ الإجابة: الخيار ${parseInt(q.correct) + 1}
          </div>
        </div>
        <div class="item-actions">
          <button class="item-btn" onclick="quizManager.delete(${i})">🗑️</button>
        </div>
      </div>
    `).join('');
  }

  export() {
    return this.questions;
  }
}

const quizManager = new QuizManager();

document.getElementById('addQuestion').addEventListener('click', (e) => {
  e.preventDefault();

  const options = [
    { ar: document.querySelector('[data-option="0-ar"]').value, fr: document.querySelector('[data-option="0-fr"]').value },
    { ar: document.querySelector('[data-option="1-ar"]').value, fr: document.querySelector('[data-option="1-fr"]').value },
    { ar: document.querySelector('[data-option="2-ar"]').value, fr: document.querySelector('[data-option="2-fr"]').value },
    { ar: document.querySelector('[data-option="3-ar"]').value, fr: document.querySelector('[data-option="3-fr"]').value }
  ];

  quizManager.add({
    q: {
      ar: document.getElementById('questionAr').value,
      fr: document.getElementById('questionFr').value
    },
    options: options,
    correct: document.getElementById('correctOption').value,
    explain: {
      ar: document.getElementById('explainAr').value,
      fr: document.getElementById('explainFr').value
    }
  });
});

// ════════════════════════════════════════════════════════════════════════════
// ⑨ تصدير JSON
// ════════════════════════════════════════════════════════════════════════════

function buildLessonJSON() {
  const id = document.getElementById('lessonId').value.trim();
  const level = document.getElementById('lessonLevel').value;
  const branch = document.getElementById('lessonBranch').value;
  const fig = document.getElementById('lessonFig').value;
  const duration = parseInt(document.getElementById('lessonDuration').value) || 0;

  if (!id || !level || !branch || !fig || !duration) {
    alert('⚠️ ملء البيانات الأساسية مطلوب!');
    return null;
  }

  const content = quill.getLength() > 1 ? quill.root.innerHTML : '';

  return {
    id: id,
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
        ar: content,
        fr: document.getElementById('descFr').value
      }
    ],
    figs: [],
    quiz: quizManager.export()
  };
}

// ════════════════════════════════════════════════════════════════════════════
// ⑩ أزرار الإجراءات
// ════════════════════════════════════════════════════════════════════════════

document.getElementById('saveLessonDraft').addEventListener('click', (e) => {
  e.preventDefault();
  saveLessonDraft();
  alert('✅ تم الحفظ!');
});

document.getElementById('exportLessonJSON').addEventListener('click', (e) => {
  e.preventDefault();
  const lesson = buildLessonJSON();
  if (!lesson) return;

  jsonOutput.value = JSON.stringify(lesson, null, 2);
  exportModal.style.display = 'flex';
});

document.getElementById('clearLesson').addEventListener('click', (e) => {
  e.preventDefault();
  if (confirm('⚠️ هل أنت متأكّد؟')) {
    lessonForm.reset();
    quill.setContents([]);
    localStorage.removeItem(STORAGE_KEYS.lesson);
    previewContent.innerHTML = '<div class="preview-placeholder">👈 ابدأ بالكتابة</div>';
  }
});

document.getElementById('exportQuiz').addEventListener('click', (e) => {
  e.preventDefault();
  const quiz = quizManager.export();
  jsonOutput.value = JSON.stringify(quiz, null, 2);
  exportModal.style.display = 'flex';
});

document.getElementById('closeModal').addEventListener('click', () => {
  exportModal.style.display = 'none';
});

document.getElementById('copyJSON').addEventListener('click', () => {
  jsonOutput.select();
  document.execCommand('copy');
  alert('✅ تم النسخ!');
});

document.getElementById('downloadJSON').addEventListener('click', () => {
  const text = jsonOutput.value;
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'export.json';
  a.click();
  URL.revokeObjectURL(url);
});

// ════════════════════════════════════════════════════════════════════════════
// ⑪ الحفظ التلقائي والمعاينة
// ════════════════════════════════════════════════════════════════════════════

lessonForm.addEventListener('input', () => {
  saveLessonDraft();
  updatePreview();
});

quill.on('text-change', () => {
  saveLessonDraft();
  updatePreview();
});

// ════════════════════════════════════════════════════════════════════════════
// ⑫ التهيئة على التحميل
// ════════════════════════════════════════════════════════════════════════════

window.addEventListener('load', () => {
  restoreLessonDraft();
  updatePreview();
});

window.addEventListener('beforeunload', () => {
  saveLessonDraft();
});

exportModal.addEventListener('click', (e) => {
  if (e.target === exportModal) {
    exportModal.style.display = 'none';
  }
});
