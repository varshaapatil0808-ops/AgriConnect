// AgriConnect - Bilingual i18n Engine (English + Kannada)
// Developer: Varsha Patil

let currentLang = localStorage.getItem('agriconnect_lang') || 'en';
let translations = {};

async function loadTranslations(lang) {
  try {
    const res = await fetch(`/i18n/${lang}.json`);
    translations = await res.json();
    currentLang = lang;
    localStorage.setItem('agriconnect_lang', lang);
    applyTranslations();
    document.documentElement.lang = lang;
    updateLanguageToggleUI();
  } catch (err) {
    console.error('Failed to load translations:', err);
  }
}

function t(path, fallback = '') {
  const keys = path.split('.');
  let val = translations;
  for (const k of keys) {
    if (val && val[k] !== undefined) {
      val = val[k];
    } else {
      return fallback || path;
    }
  }
  return val;
}

function applyTranslations() {
  // Elements with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const translated = t(key);
    if (translated) {
      el.textContent = translated;
    }
  });

  // Input placeholders with data-i18n-placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const translated = t(key);
    if (translated) {
      el.setAttribute('placeholder', translated);
    }
  });
}

function toggleLanguage() {
  const nextLang = currentLang === 'en' ? 'kn' : 'en';
  loadTranslations(nextLang);
}

function updateLanguageToggleUI() {
  const btn = document.getElementById('lang-toggle-btn');
  if (btn) {
    btn.innerHTML = currentLang === 'en' 
      ? '<span class="font-bold">ಕನ್ನಡ</span> <span class="text-xs opacity-75">KN</span>' 
      : '<span class="font-bold">English</span> <span class="text-xs opacity-75">EN</span>';
  }
}

// Auto-initialize on load
document.addEventListener('DOMContentLoaded', () => {
  loadTranslations(currentLang);
  const btn = document.getElementById('lang-toggle-btn');
  if (btn) {
    btn.addEventListener('click', toggleLanguage);
  }
});

window.i18n = {
  load: loadTranslations,
  t: t,
  toggle: toggleLanguage,
  getCurrent: () => currentLang
};
