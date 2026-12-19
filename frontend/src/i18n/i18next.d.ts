import 'i18next';

import type en from './locales/en.json';

// Typed keys: `t('home.guest.title')` is checked against en.json. uk.json must carry the same keys (checked in index.ts).
declare module 'i18next' {
    interface CustomTypeOptions {
        defaultNS: 'translation';
        resources: { translation: typeof en };
    }
}
