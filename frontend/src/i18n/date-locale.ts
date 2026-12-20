import type { Locale } from 'date-fns';
import { enUS, uk } from 'date-fns/locale';

import type { Language } from '@remindme/contracts/auth';

import { getCurrentLanguage } from '@/i18n';

const dateLocales: Record<Language, Locale> = { en: enUS, uk };

/** The date-fns locale for the current language. Pass it as `{ locale }` to `format()` for any date the user reads. */
export const getDateLocale = (): Locale => dateLocales[getCurrentLanguage()];
