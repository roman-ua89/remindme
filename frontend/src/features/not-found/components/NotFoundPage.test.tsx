import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotFoundPage } from '@/features/not-found/components/NotFoundPage';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
    routerState: { location: { pathname: '/bogus', searchStr: '', search: {} } },
}));

// The header has its own tests and needs the query client and the auth dialog, which this page test does not set up.
vi.mock('@/components/layout/AppHeader', () => ({ AppHeader: () => null }));

vi.mock('@tanstack/react-router', () => ({
    useNavigate: () => mocks.navigate,
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) => select(mocks.routerState),
    Link: ({ to, search, children, className }: { to: string; search: unknown; children: ReactNode; className?: string }) => (
        <a href={to} data-search={JSON.stringify(search)} className={className}>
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
    mocks.routerState.location = { pathname: '/bogus', searchStr: '', search: {} };
});
afterEach(async () => {
    cleanup();
    await i18next.changeLanguage('en');
});

describe('NotFoundPage "Go to Home"', () => {
    it('goes to the home page', () => {
        render(<NotFoundPage />);

        fireEvent.click(screen.getByRole('button', { name: en.notFound.goHome }));

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/' });
    });
});

describe('NotFoundPage feedback link', () => {
    it('opens a bug report with the address the visitor came from', () => {
        mocks.routerState.location = { pathname: '/categories/x/bogus', searchStr: '?tab=1', search: { tab: '1' } };
        render(<NotFoundPage />);

        const link = screen.getByRole('link', { name: 'Send feedback' });

        expect(link.getAttribute('href')).toBe('/feedback');
        expect(JSON.parse(link.getAttribute('data-search') ?? '{}')).toEqual({ type: 'bug', from: '/categories/x/bogus?tab=1' });
    });
});

describe('NotFoundPage languages', () => {
    it.each([
        ['en', 'Send feedback'],
        ['uk', 'Надіслати відгук'],
    ] as const)('renders the page in %s', async (language, feedbackLinkName) => {
        await i18next.changeLanguage(language);
        const copy = language === 'en' ? en.notFound : uk.notFound;
        render(<NotFoundPage />);

        expect(screen.getByRole('img', { name: copy.code })).toBeTruthy();
        expect(screen.getByText(copy.eyebrow)).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: copy.title })).toBeTruthy();
        expect(screen.getByText(copy.body)).toBeTruthy();
        expect(screen.getByRole('button', { name: copy.goHome })).toBeTruthy();
        expect(screen.getByRole('link', { name: feedbackLinkName })).toBeTruthy();
    });
});
