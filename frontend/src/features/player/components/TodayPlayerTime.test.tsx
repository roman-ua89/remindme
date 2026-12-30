import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { TodayPlayerTime } from '@/features/player/components/TodayPlayerTime';
import { formatDuration } from '@/features/player/utils/format-duration';
import type { LibraryStatsResponse } from '@/features/stats/types';
import en from '@/i18n/locales/en';

const mocks = vi.hoisted(() => ({ getLibraryStats: vi.fn(), getTodayActivity: vi.fn() }));

vi.mock('@/features/stats/api', () => ({ getLibraryStats: mocks.getLibraryStats }));
vi.mock('@/features/activity/api', () => ({ getTodayActivity: mocks.getTodayActivity }));

const PLAYER_SECONDS = 754;
const TIME = formatDuration(PLAYER_SECONDS);

const stats = (overrides: Partial<LibraryStatsResponse>): LibraryStatsResponse => ({
    categoriesCount: 1,
    topicsCount: 1,
    entitiesCount: 1,
    includedEntitiesCount: 1,
    memory: { new: 1, learning: 0, memorized: 0 },
    firstEntityCreated: true,
    playerOpened: true,
    ...overrides,
});

/** Renders the header timer and returns its client, so a test can wait until the stats request has settled. */
function renderTimer() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    const view = render(
        <QueryClientProvider client={queryClient}>
            <TodayPlayerTime />
        </QueryClientProvider>,
    );

    return { ...view, queryClient };
}

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.getLibraryStats.mockReset();
    mocks.getTodayActivity.mockReset();
    mocks.getTodayActivity.mockResolvedValue({ playerSeconds: PLAYER_SECONDS });
});
afterEach(cleanup);

describe('TodayPlayerTime', () => {
    it('renders nothing before the first card (state A) and does not request today activity', async () => {
        mocks.getLibraryStats.mockResolvedValue(
            stats({ entitiesCount: 0, includedEntitiesCount: 0, firstEntityCreated: false, playerOpened: false }),
        );
        const { container, queryClient } = renderTimer();

        await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));

        expect(mocks.getLibraryStats).toHaveBeenCalled();
        expect(container.innerHTML).toBe('');
        expect(mocks.getTodayActivity).not.toHaveBeenCalled();
    });

    it('renders nothing once a card exists but the Player was never opened (state B)', async () => {
        mocks.getLibraryStats.mockResolvedValue(stats({ firstEntityCreated: true, playerOpened: false }));
        const { container, queryClient } = renderTimer();

        await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0));

        expect(mocks.getLibraryStats).toHaveBeenCalled();
        expect(container.innerHTML).toBe('');
        expect(mocks.getTodayActivity).not.toHaveBeenCalled();
    });

    it('shows today’s Player time once the Player was opened (state C)', async () => {
        mocks.getLibraryStats.mockResolvedValue(stats({ firstEntityCreated: true, playerOpened: true }));
        renderTimer();

        expect(await screen.findByText(TIME)).toBeTruthy();
        expect(mocks.getTodayActivity).toHaveBeenCalled();
    });

    it('renders nothing while the stats load, and does not request today activity', async () => {
        mocks.getLibraryStats.mockReturnValue(new Promise(() => {}));
        const { container } = renderTimer();

        expect(mocks.getLibraryStats).toHaveBeenCalled();
        expect(container.innerHTML).toBe('');
        expect(mocks.getTodayActivity).not.toHaveBeenCalled();
    });

    it('shows the timer when the stats fail to load', async () => {
        mocks.getLibraryStats.mockRejectedValue(new Error('offline'));
        renderTimer();

        expect(await screen.findByText(TIME)).toBeTruthy();
    });
});
