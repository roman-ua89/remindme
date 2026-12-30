import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SignedInHome } from '@/features/home/components/SignedInHome';
import en from '@/i18n/locales/en';

// The real TreeCard and LibraryStats render here; SignedInHome.test.tsx mocks TreeCard, so this case lives in its own file.
const mocks = vi.hoisted(() => ({ getLibraryStats: vi.fn() }));

vi.mock('@/features/stats/api', () => ({ getLibraryStats: mocks.getLibraryStats }));
vi.mock('@/features/score/queries/use-score', () => ({ useScore: () => ({ data: undefined }) }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => () => {} }));
vi.mock('@/features/onboarding/components/GettingStarted', () => ({ GettingStarted: () => null }));
vi.mock('@/features/home/components/FirstCardPanel', () => ({ FirstCardPanel: () => null }));
vi.mock('@/features/activity/components/DailyActivityChart', () => ({ DailyActivityChart: () => null }));
vi.mock('@/features/activity/components/PlayerTimeChart', () => ({ PlayerTimeChart: () => null }));

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.getLibraryStats.mockReset();
});
afterEach(cleanup);

describe('SignedInHome when the stats fail', () => {
    it('keeps the tree on screen and does not refetch in a loop', async () => {
        mocks.getLibraryStats.mockImplementation(() => new Promise((_, reject) => setTimeout(() => reject(new Error('offline')), 20)));
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

        render(
            <QueryClientProvider client={queryClient}>
                <SignedInHome />
            </QueryClientProvider>,
        );

        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 300));
        });

        expect(screen.getByRole('heading', { name: en.home.tree.title })).toBeTruthy();
        expect(mocks.getLibraryStats.mock.calls.length).toBeLessThanOrEqual(3);
    });
});
