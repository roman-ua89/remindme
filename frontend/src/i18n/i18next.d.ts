import 'i18next';

import type en from './locales/en';

// Typed keys: `t('home.guest.title')` is checked against locales/en. uk must carry the same keys (checked in locales/uk/index.ts).
declare module 'i18next' {
    interface CustomTypeOptions {
        defaultNS: 'translation';
        resources: { translation: typeof en };
    }
}
