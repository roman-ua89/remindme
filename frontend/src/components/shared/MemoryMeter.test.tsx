import { cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { MemoryMeter } from '@/components/shared/MemoryMeter';
import en from '@/i18n/locales/en';

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

afterEach(cleanup);

describe('MemoryMeter', () => {
    it('says how many cards are memorized out of the countable ones', () => {
        render(<MemoryMeter counts={{ new: 3, learning: 3, memorized: 12 }} />);

        expect(screen.getByText('12 of 18 memorized')).toBeTruthy();
    });

    it('fills the bar by the share of memorized cards, and hides the bar from assistive technology', () => {
        const { container } = render(<MemoryMeter counts={{ new: 3, learning: 3, memorized: 12 }} />);

        const bar = container.querySelector('[aria-hidden="true"]');
        const fill = bar?.firstElementChild as HTMLElement;
        expect(bar).not.toBeNull();
        expect(parseFloat(fill.style.width)).toBeCloseTo(66.67, 1);
        expect(screen.getByText('12 of 18 memorized').closest('[aria-hidden="true"]')).toBeNull();
    });

    it('renders nothing when there are no countable cards', () => {
        const { container } = render(<MemoryMeter counts={{ new: 0, learning: 0, memorized: 0 }} />);

        expect(container.innerHTML).toBe('');
    });
});
