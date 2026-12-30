import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TreeCard } from '@/features/home/components/TreeCard';
import en from '@/i18n/locales/en';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@/features/score/queries/use-score', () => ({ useScore: () => ({ data: { totalDrops: 0 } }) }));
vi.mock('@/features/home/components/LibraryStats', () => ({ LibraryStats: () => <p>library stats</p> }));
vi.mock('@/features/home/components/MemoryBar', () => ({ MemoryBar: () => <p>memory bar</p> }));

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const queryButton = (name: string) => screen.queryByRole('button', { name });

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.navigate.mockReset();
});
afterEach(cleanup);

describe('TreeCard before the first recall', () => {
    it('shows the first-recall rule, the title and the library stats', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={1} />);

        expect(screen.getByRole('heading', { name: 'Your tree · Sprout' })).toBeTruthy();
        expect(screen.getByText(en.home.tree.firstRecallRule)).toBeTruthy();
        expect(screen.queryByText(en.home.tree.dropRule)).toBeNull();
        expect(screen.getByText('library stats')).toBeTruthy();
    });

    it('shows the library stats and no memory bar', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={1} />);

        expect(screen.getByText('library stats')).toBeTruthy();
        expect(screen.queryByText('memory bar')).toBeNull();
    });

    it('stacks "Revise my cards" over "Open my categories", and each leads where its name says', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={3} />);

        fireEvent.click(button('Revise my cards'));
        expect(mocks.navigate).toHaveBeenLastCalledWith({ to: '/player', search: { scope: 'all' } });

        fireEvent.click(button('Open my categories'));
        expect(mocks.navigate).toHaveBeenLastCalledWith({ to: '/categories' });
    });

    it('makes "Revise my cards" the accent button with a filled play icon, and "Open my categories" green', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={1} />);

        const revise = button('Revise my cards');
        expect(revise.className).toContain('bg-primary');
        expect(revise.className).toContain('h-14 px-7 text-lg');
        const icon = revise.querySelector('svg');
        expect(icon?.getAttribute('aria-hidden')).toBe('true');
        expect(icon?.getAttribute('fill')).toBe('currentColor');

        const categories = button('Open my categories');
        expect(categories.className).toContain('bg-positive');
        expect(categories.className).not.toContain('bg-primary');
        expect(categories.className).toContain('h-14 px-7 text-lg');
    });

    it('stacks the two buttons with a 10px gap', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={1} />);

        expect(button('Revise my cards').parentElement?.className).toContain('gap-2.5');
        expect(button('Open my categories').parentElement).toBe(button('Revise my cards').parentElement);
    });

    it('shows only "Open my categories", in the accent colour, when every card is hidden', () => {
        render(<TreeCard beforeFirstRecall includedEntitiesCount={0} />);

        expect(queryButton('Revise my cards')).toBeNull();
        const categories = button('Open my categories');
        expect(categories.className).toContain('bg-primary');
        expect(categories.className).not.toContain('bg-positive');

        fireEvent.click(categories);
        expect(mocks.navigate).toHaveBeenLastCalledWith({ to: '/categories' });
    });
});

describe('TreeCard after the Player was opened (state C)', () => {
    it('shows the drop rule and a single accent "Open my categories"', () => {
        render(<TreeCard />);

        expect(screen.getByText(en.home.tree.dropRule)).toBeTruthy();
        expect(screen.queryByText(en.home.tree.firstRecallRule)).toBeNull();
        expect(queryButton('Revise my cards')).toBeNull();
        expect(button('Open my categories').className).toContain('bg-primary');
        expect(button('Open my categories').className).not.toContain('bg-positive');

        fireEvent.click(button('Open my categories'));
        expect(mocks.navigate).toHaveBeenLastCalledWith({ to: '/categories' });
    });

    it('never shows "Revise my cards", even with included cards', () => {
        render(<TreeCard includedEntitiesCount={3} />);

        expect(queryButton('Revise my cards')).toBeNull();
        expect(screen.getByText(en.home.tree.dropRule)).toBeTruthy();
    });

    it('shows the memory bar and no library stats', () => {
        render(<TreeCard />);

        expect(screen.getByText('memory bar')).toBeTruthy();
        expect(screen.queryByText('library stats')).toBeNull();
    });
});
