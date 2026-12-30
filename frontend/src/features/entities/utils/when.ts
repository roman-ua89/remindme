import { differenceInCalendarDays, differenceInMonths, differenceInYears, startOfDay } from 'date-fns';
import i18next from 'i18next';

import type { Language } from '@remindme/contracts/auth';

/** Months and years always carry their number ("1 month ago"), so `numeric: 'always'`. */
const RELATIVE: Record<Language, Intl.RelativeTimeFormat> = {
    en: new Intl.RelativeTimeFormat('en', { numeric: 'always' }),
    uk: new Intl.RelativeTimeFormat('uk', { numeric: 'always' }),
};

/** A 'YYYY-MM-DD' day as the local calendar day; `new Date('YYYY-MM-DD')` would be UTC midnight, a day off west of UTC. */
const parseLocalDay = (day: string): Date => {
    const [year, month, date] = day.split('-').map(Number);
    return new Date(year, month - 1, date);
};

/**
 * How long ago a local calendar day was, in `language`: "today", "yesterday", "3 days ago", then whole months and whole years.
 * The day words are `memory.when.*` in the locale files, not Intl's, because Intl's Ukrainian for the day before is a different word.
 * A day after `now` reads as today.
 */
export const when = (day: string, now: Date, language: Language): string => {
    const relative = RELATIVE[language];
    const today = startOfDay(now);
    const then = parseLocalDay(day);

    if (then >= today) return i18next.t('memory.when.today', { lng: language });

    const days = differenceInCalendarDays(today, then);
    if (days === 1) return i18next.t('memory.when.yesterday', { lng: language });

    const years = differenceInYears(today, then);
    if (years >= 1) return relative.format(-years, 'year');

    const months = differenceInMonths(today, then);
    if (months >= 1) return relative.format(-months, 'month');

    return relative.format(-days, 'day');
};
