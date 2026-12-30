import { cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { MemoryBar } from '@/features/home/components/MemoryBar';
import en from '@/i18n/locales/en';

const mocks = vi.hoisted(() => ({ data: undefined as { memory: { new: number; learning: number; memorized: number } } | undefined }));

vi.mock('@/features/stats/queries/use-library-stats', () => ({ useLibraryStats: () => ({ data: mocks.data }) }));

const segments = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLElement>('[data-memory-state]'));
const legend = () => screen.getByRole('list', { name: en.memory.label });

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.data = undefined;
});
afterEach(cleanup);

describe('MemoryBar', () => {
    it('draws Memorized, Learning and New in that order, each as wide as its count', () => {
        mocks.data = { memory: { new: 12, learning: 43, memorized: 32 } };
        const { container } = render(<MemoryBar />);

        const drawn = segments(container);
        expect(drawn.map((segment) => segment.dataset.memoryState)).toEqual(['memorized', 'learning', 'new']);
        expect(drawn.map((segment) => segment.style.flexGrow)).toEqual(['32', '43', '12']);
        drawn.forEach((segment) => expect(segment.style.flexBasis).toBe('0px'));
    });

    it('draws no segment for a state with no cards', () => {
        mocks.data = { memory: { new: 0, learning: 5, memorized: 0 } };
        const { container } = render(<MemoryBar />);

        const drawn = segments(container);
        expect(drawn.map((segment) => segment.dataset.memoryState)).toEqual(['learning']);
    });

    it('draws an empty track and zeros when there are no cards', () => {
        mocks.data = { memory: { new: 0, learning: 0, memorized: 0 } };
        const { container } = render(<MemoryBar />);

        expect(segments(container)).toHaveLength(0);
        expect(legend().textContent).toBe('Memorized 0Learning 0New 0');
    });

    it('draws an empty track and dashes while the stats load', () => {
        mocks.data = undefined;
        const { container } = render(<MemoryBar />);

        expect(segments(container)).toHaveLength(0);
        expect(legend().textContent).toBe('Memorized —Learning —New —');
    });

    it('names the legend in the order of the bar, with the counts as text', () => {
        mocks.data = { memory: { new: 12, learning: 43, memorized: 32 } };
        render(<MemoryBar />);

        const items = Array.from(legend().querySelectorAll('li')).map((item) => item.textContent);
        expect(items).toEqual(['Memorized 32', 'Learning 43', 'New 12']);
    });
});
