import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentUser } from '@/features/auth/api';
import en from '@/i18n/locales/en';
import { queryClient } from '@/lib/query-client';
import { routeTree } from '@/routeTree.gen';

const mocks = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock('@/features/auth/api', () => ({ getCurrentUser: vi.fn(async () => mocks.user) }));

// The header has its own tests; the footer needs the build-time app version. Both are outside what routing decides.
vi.mock('@/components/layout/AppHeader', () => ({ AppHeader: () => null }));
vi.mock('@/lib/app-version', () => ({ APP_VERSION: 'test' }));

// The route tree imports `@/i18n`, which reads localStorage at import and this environment has none. This file starts i18next itself.
vi.mock('@/i18n', () => ({
    applyLanguage: vi.fn(),
    getCurrentLanguage: () => 'en',
    toLanguage: (value: unknown) => (value === 'uk' ? 'uk' : 'en'),
    LANGUAGE_STORAGE_KEY: 'remindme_language',
}));

// The root route renders both devtools panels; they are development tools, not part of the routing under test.
vi.mock('@tanstack/react-devtools', () => ({ TanStackDevtools: () => null }));
vi.mock('@tanstack/react-router-devtools', () => ({ TanStackRouterDevtoolsPanel: () => null }));

/** The same router options as main.tsx, with a memory history at the given address. */
const createTestRouter = (path: string) =>
    createRouter({
        routeTree,
        context: { queryClient },
        history: createMemoryHistory({ initialEntries: [path] }),
        notFoundMode: 'root',
    });

const hasGlobalNotFound = (router: ReturnType<typeof createTestRouter>) => router.state.matches.some((match) => match.globalNotFound === true);

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    queryClient.clear();
    mocks.user = null;
});
afterEach(() => {
    cleanup();
});

describe('404 for a guest', () => {
    it.each(['/bogus', '/categories/x/bogus'])('shows the 404 page at %s', async (path) => {
        const router = createTestRouter(path);
        await router.load();

        render(<RouterProvider router={router} />);

        expect(await screen.findByRole('heading', { level: 1, name: en.notFound.title })).toBeTruthy();
        expect(router.state.location.pathname).toBe(path);
    });

    it('still redirects /categories to sign-in', async () => {
        const router = createTestRouter('/categories');
        await router.load();

        await waitFor(() => expect(router.state.location.pathname).toBe('/'));
        expect(router.state.location.search).toMatchObject({ auth: 'login' });
        expect(hasGlobalNotFound(router)).toBe(false);
    });
});

describe('404 for a signed-in user', () => {
    it.each(['/bogus', '/categories/x/bogus', '/auth/bogus'])('is not redirected away from %s by a guard', async (path) => {
        mocks.user = { id: 'user-1' };
        const router = createTestRouter(path);
        await router.load();

        expect(getCurrentUser).toHaveBeenCalled();
        expect(hasGlobalNotFound(router)).toBe(true);
        expect(router.state.location.pathname).toBe(path);
    });
});
