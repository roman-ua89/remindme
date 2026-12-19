import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, languageSchema } from '@remindme/contracts/auth';
import type { Language } from '@remindme/contracts/auth';

import en from './locales/en.json';
import uk from './locales/uk.json';

/** localStorage key: the language this browser shows. A guest's pick, or the account's language once it has loaded. */
export const LANGUAGE_STORAGE_KEY = 'remindme_language';

const resources = {
    en: { translation: en },
    // `satisfies` makes a key missing from uk.json a type error.
    uk: { translation: uk satisfies typeof en },
};

/** Any value (a stored or an API one) as a supported language; anything else is the default. */
export const toLanguage = (value: unknown): Language => {
    const parsed = languageSchema.safeParse(value);
    return parsed.success ? parsed.data : DEFAULT_LANGUAGE;
};

void i18n.use(initReactI18next).init({
    resources,
    lng: toLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY)),
    fallbackLng: DEFAULT_LANGUAGE,
    interpolation: { escapeValue: false },
});

document.documentElement.lang = toLanguage(i18n.language);

export const getCurrentLanguage = (): Language => toLanguage(i18n.language);

/** Switches the UI and remembers the choice in this browser. */
export const applyLanguage = (language: Language) => {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    void i18n.changeLanguage(language);
    document.documentElement.lang = language;
};

export { i18n };
