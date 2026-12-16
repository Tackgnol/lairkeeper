import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enCommon from './en/common.json';
import enGrimoire from './en/grimoire.json';
import enRules from './en/rules.json';
import plCommon from './pl/common.json';
import plGrimoire from './pl/grimoire.json';

const LANG_STORAGE_KEY = 'wo_lang';

/** Initialize i18next with English and Polish bundles (proper names kept in English per Q4). */
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources: {
      en: { common: enCommon, rules: enRules, grimoire: enGrimoire },
      pl: { common: plCommon, rules: enRules, grimoire: plGrimoire },
    },
    lng: 'en',
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common', 'rules', 'grimoire'],
    interpolation: { escapeValue: false },
  });
}

/** Detect and restore preferred browser/saved language on client mount. */
export function restorePreferredLanguage(): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'pl') {
      void i18n.changeLanguage(saved);
      return;
    }
    if (navigator.language.toLowerCase().startsWith('pl')) {
      void i18n.changeLanguage('pl');
    }
  } catch {
    // Ignore storage errors
  }
}

/** Switch UI language and persist preference to localStorage. */
export function setPreferredLanguage(lang: 'en' | 'pl'): void {
  void i18n.changeLanguage(lang);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors
    }
  }
}

export default i18n;
