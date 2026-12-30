import { cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { MemoryChip } from '@/features/entities/components/MemoryChip';
import en from '@/i18n/locales/en';

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

afterEach(cleanup);

describe('MemoryChip', () => {
    it('shows "New" with no dots, no tick and no step text', () => {
        const { container } = render(<MemoryChip state='new' step={0} />);

        expect(screen.getByText('New')).toBeTruthy();
        expect(container.querySelector('svg')).toBeNull();
        expect(container.querySelector('.size-1\\.5')).toBeNull();
        expect(screen.queryByText(/^Step \d of 3$/)).toBeNull();
    });

    it('shows "Learning" with three dots, two of them filled at step 2, and the step as text', () => {
        const { container } = render(<MemoryChip state='learning' step={2} />);

        expect(screen.getByText('Learning')).toBeTruthy();
        expect(screen.getByText('Step 2 of 3')).toBeTruthy();
        expect(container.querySelectorAll('.size-1\\.5').length).toBe(3);
        expect(container.querySelectorAll('.size-1\\.5.bg-info-foreground').length).toBe(2);
        expect(container.querySelectorAll('.size-1\\.5.bg-info-border').length).toBe(1);
    });

    it('shows "Memorized" with a tick and no dots or step text', () => {
        const { container } = render(<MemoryChip state='memorized' step={2} />);

        expect(screen.getByText('Memorized')).toBeTruthy();
        expect(container.querySelector('svg')).not.toBeNull();
        expect(container.querySelector('.size-1\\.5')).toBeNull();
        expect(screen.queryByText(/^Step \d of 3$/)).toBeNull();
    });
});
