import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import { when } from '@/features/entities/utils/when';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const NOW = new Date(2026, 11, 30, 15, 0);

beforeAll(async () => {
    await i18next.init({ resources: { en: { translation: en }, uk: { translation: uk } }, lng: 'en', fallbackLng: 'en' });
});

describe('when', () => {
    it.each([
        ['today', '2026-12-30', 'today', 'сьогодні'],
        ['yesterday', '2026-12-29', 'yesterday', 'вчора'],
        ['3 days', '2026-12-27', '3 days ago', '3 дні тому'],
        ['1 month', '2026-11-30', '1 month ago', '1 місяць тому'],
        ['6 months', '2026-06-30', '6 months ago', '6 місяців тому'],
        ['2 years', '2024-12-30', '2 years ago', '2 роки тому'],
        ['a future day', '2027-01-02', 'today', 'сьогодні'],
    ])('%s, in English and Ukrainian', (_, day, expectedEn, expectedUk) => {
        expect(when(day, NOW, 'en')).toBe(expectedEn);
        expect(when(day, NOW, 'uk')).toBe(expectedUk);
    });

    it('reads the day as the local calendar day, not as UTC midnight', () => {
        expect(when('2026-12-30', new Date(2026, 11, 30, 0, 30), 'en')).toBe('today');
        expect(when('2026-12-29', new Date(2026, 11, 30, 23, 30), 'en')).toBe('yesterday');
    });
});
