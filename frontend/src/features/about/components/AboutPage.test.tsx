import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { AboutPage } from '@/features/about/components/AboutPage';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    routerState: { location: { pathname: '/about', searchStr: '', search: {} } },
    user: null as { id: string } | null | undefined,
    isPending: false,
}));

// The header has its own tests and needs the query client and the auth dialog, which this page test does not set up.
vi.mock('@/components/layout/AppHeader', () => ({ AppHeader: () => null }));

vi.mock('@/features/auth/queries/use-current-user', () => ({
    useCurrentUser: () => ({ data: mocks.user, isPending: mocks.isPending }),
}));

vi.mock('@tanstack/react-router', () => ({
    useNavigate: () => mocks.navigate,
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) => select(mocks.routerState),
    Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
        <a href={to} className={className}>
            {children}
        </a>
    ),
}));

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en }, uk: { translation: uk } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.user = null;
    mocks.isPending = false;
});
afterEach(async () => {
    cleanup();
    await i18next.changeLanguage('en');
});

describe('AboutPage "Log in"', () => {
    it('shows "Log in" to a guest, and it opens the sign-in dialog on Home', () => {
        render(<AboutPage />);

        fireEvent.click(screen.getByRole('button', { name: en.about.cta.logIn }));

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/', search: { auth: 'login' } });
    });

    it('hides "Log in" from a signed-in user', () => {
        mocks.user = { id: 'user-1' };
        render(<AboutPage />);

        expect(screen.queryByRole('button', { name: en.about.cta.logIn })).toBeNull();
    });

    it('hides "Log in" while the current user is still loading', () => {
        mocks.user = undefined;
        mocks.isPending = true;
        render(<AboutPage />);

        expect(screen.queryByRole('button', { name: en.about.cta.logIn })).toBeNull();
    });
});

describe('AboutPage "See how it works"', () => {
    it('does nothing when clicked', () => {
        render(<AboutPage />);

        fireEvent.click(screen.getByRole('button', { name: en.about.cta.seeHowItWorks }));

        expect(mocks.navigate).not.toHaveBeenCalled();
    });
});

describe('AboutPage languages', () => {
    it.each(['en', 'uk'] as const)('renders the page in %s', async (language) => {
        await i18next.changeLanguage(language);
        const copy = language === 'en' ? en.about : uk.about;
        render(<AboutPage />);

        expect(screen.getByRole('heading', { level: 1, name: copy.title })).toBeTruthy();
        expect(screen.getByRole('button', { name: copy.cta.seeHowItWorks })).toBeTruthy();
        expect(screen.getByRole('button', { name: copy.cta.logIn })).toBeTruthy();
    });
});
