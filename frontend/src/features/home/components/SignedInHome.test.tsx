import type { LibraryStatsResponse } from '@remindme/contracts/stats';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SignedInHome } from '@/features/home/components/SignedInHome';

const mocks = vi.hoisted(() => ({ getLibraryStats: vi.fn() }));

vi.mock('@/features/stats/api', () => ({ getLibraryStats: mocks.getLibraryStats }));
vi.mock('@/features/onboarding/components/GettingStarted', () => ({ GettingStarted: () => null }));
vi.mock('@/features/home/components/FirstCardPanel', () => ({ FirstCardPanel: () => <p>first card panel</p> }));
vi.mock('@/features/home/components/TreeCard', () => ({
    TreeCard: ({ beforeFirstRecall, includedEntitiesCount }: { beforeFirstRecall?: boolean; includedEntitiesCount?: number }) => (
        <p>{beforeFirstRecall ? `tree before first recall, ${includedEntitiesCount} to revise` : 'tree'}</p>
    ),
}));
vi.mock('@/features/activity/components/DailyActivityChart', () => ({ DailyActivityChart: () => <p>daily activity</p> }));
vi.mock('@/features/activity/components/PlayerTimeChart', () => ({ PlayerTimeChart: () => <p>revision time</p> }));

const CHARTS = ['daily activity', 'revision time'];
const FULL_PAGE = ['tree', ...CHARTS];

const stats = (overrides: Partial<LibraryStatsResponse>): LibraryStatsResponse => ({
    categoriesCount: 0,
    topicsCount: 0,
    entitiesCount: 0,
    includedEntitiesCount: 0,
    memory: { new: 0, learning: 0, memorized: 0 },
    firstEntityCreated: false,
    playerOpened: false,
    ...overrides,
});

function renderHome() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
        <QueryClientProvider client={queryClient}>
            <SignedInHome />
        </QueryClientProvider>,
    );
}

beforeEach(() => {
    mocks.getLibraryStats.mockReset();
});
afterEach(cleanup);

describe('SignedInHome', () => {
    it('shows the first-card panel and no tree or charts before the first card', async () => {
        mocks.getLibraryStats.mockResolvedValue(stats({ categoriesCount: 1, topicsCount: 1 }));
        renderHome();

        expect(await screen.findByText('first card panel')).toBeTruthy();
        FULL_PAGE.forEach((text) => expect(screen.queryByText(text)).toBeNull());
    });

    it('shows the tree and no charts once a card exists but the Player was never opened', async () => {
        mocks.getLibraryStats.mockResolvedValue(stats({ entitiesCount: 3, includedEntitiesCount: 2, firstEntityCreated: true }));
        renderHome();

        expect(await screen.findByText('tree before first recall, 2 to revise')).toBeTruthy();
        CHARTS.forEach((text) => expect(screen.queryByText(text)).toBeNull());
        expect(screen.queryByText('tree')).toBeNull();
        expect(screen.queryByText('first card panel')).toBeNull();
    });

    it('shows the full page once the Player was opened, even if every card was deleted since', async () => {
        mocks.getLibraryStats.mockResolvedValue(stats({ entitiesCount: 0, firstEntityCreated: true, playerOpened: true }));
        renderHome();

        expect(await screen.findByText('tree')).toBeTruthy();
        FULL_PAGE.forEach((text) => expect(screen.getByText(text)).toBeTruthy());
        expect(screen.queryByText('first card panel')).toBeNull();
    });

    it('shows neither while the stats load', () => {
        mocks.getLibraryStats.mockReturnValue(new Promise(() => {}));
        renderHome();

        ['first card panel', ...FULL_PAGE].forEach((text) => expect(screen.queryByText(text)).toBeNull());
    });

    it('falls back to the full page when the stats fail to load', async () => {
        mocks.getLibraryStats.mockRejectedValue(new Error('offline'));
        renderHome();

        expect(await screen.findByText('tree')).toBeTruthy();
        expect(screen.queryByText('first card panel')).toBeNull();
    });
});
