import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { SiteFooter } from '@/components/layout/SiteFooter';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    routerState: { location: { pathname: '/', searchStr: '', search: {} } },
    user: null as { id: string } | null,
}));

// The build defines __APP_VERSION__ in vite.config.ts; the test config does not, so the constant is stubbed here.
vi.mock('@/lib/app-version', () => ({ APP_VERSION: '1.0.0' }));

vi.mock('@/features/auth/queries/use-current-user', () => ({
    useCurrentUser: () => ({ data: mocks.user }),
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
    mocks.routerState.location.pathname = '/';
    mocks.user = null;
});
afterEach(cleanup);

describe('SiteFooter', () => {
    it('leaves "What\'s new" without an href, and marks it disabled', () => {
        render(<SiteFooter />);

        const link = screen.getByRole('link', { name: en.common.footer.whatsNew });
        expect(link.hasAttribute('href')).toBe(false);
        expect(link.getAttribute('aria-disabled')).toBe('true');
    });

    it('links "About" to the About page', () => {
        render(<SiteFooter />);

        expect(screen.getByRole('link', { name: en.common.footer.about }).getAttribute('href')).toBe('/about');
    });

    it('shows "About" as the current page, not a link, on the About page', () => {
        mocks.routerState.location.pathname = '/about';
        render(<SiteFooter />);

        expect(screen.queryByRole('link', { name: en.common.footer.about })).toBeNull();
        expect(screen.getByText(en.common.footer.about).getAttribute('aria-current')).toBe('page');
    });

    it('opens the feedback page with the bug type from "Found a bug?"', () => {
        render(<SiteFooter />);

        fireEvent.click(screen.getByRole('button', { name: en.common.footer.foundBug }));

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/feedback', search: { type: 'bug', from: '/' } });
    });

    it('links "How it works" to its page for a guest', () => {
        render(<SiteFooter />);

        expect(screen.getByRole('link', { name: en.common.footer.howItWorks }).getAttribute('href')).toBe('/how-it-works');
    });

    it('links "How it works" to its page for a signed-in user', () => {
        mocks.user = { id: 'user-1' };
        render(<SiteFooter />);

        expect(screen.getByRole('link', { name: en.common.footer.howItWorks }).getAttribute('href')).toBe('/how-it-works');
    });

    it('shows "How it works" as the current page, not a link, on its page', () => {
        mocks.routerState.location.pathname = '/how-it-works';
        render(<SiteFooter />);

        expect(screen.queryByRole('link', { name: en.common.footer.howItWorks })).toBeNull();
        expect(screen.getByText(en.common.footer.howItWorks).getAttribute('aria-current')).toBe('page');
    });

    it('shows "Send feedback" as the current page, not a link, on the feedback page', () => {
        mocks.routerState.location.pathname = '/feedback';
        render(<SiteFooter />);

        expect(screen.queryByRole('link', { name: en.common.footer.sendFeedback })).toBeNull();
        expect(screen.getByText(en.common.footer.sendFeedback).getAttribute('aria-current')).toBe('page');
    });
});
