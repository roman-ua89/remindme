import { cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { HowItWorks } from '@/features/home/components/HowItWorks';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en }, uk: { translation: uk } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

afterEach(async () => {
    cleanup();
    await i18next.changeLanguage('en');
});

describe('HowItWorks', () => {
    it('shows three steps, each with its title and text', () => {
        render(<HowItWorks />);

        const titles = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
        expect(titles).toEqual([en.home.howItWorks.steps.make.title, en.home.howItWorks.steps.recall.title, en.home.howItWorks.steps.stick.title]);
        expect(screen.getAllByRole('listitem')).toHaveLength(3);
        expect(screen.getByText(en.home.howItWorks.steps.stick.text)).toBeTruthy();
    });

    it.each(['en', 'uk'] as const)('shows the pictures of the current language (%s)', async (language) => {
        await i18next.changeLanguage(language);
        render(<HowItWorks />);

        const pictures = screen.getAllByRole<HTMLImageElement>('img');
        expect(pictures).toHaveLength(3);
        pictures.forEach((picture, index) => {
            expect(picture.getAttribute('src')).toContain(`step-${index + 1}.${language}.png`);
        });
    });
});
