import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import type { ReactNode } from 'react';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { LEVEL_DROPS } from '@remindme/contracts/score';

import { HowItWorksPage } from '@/features/how-it-works/components/HowItWorksPage';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const mocks = vi.hoisted(() => ({
    navigate: vi.fn(),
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

describe('HowItWorksPage languages', () => {
    it.each(['en', 'uk'] as const)('renders the title and the five sections in %s', async (language) => {
        await i18next.changeLanguage(language);
        const copy = language === 'en' ? en.howItWorks : uk.howItWorks;
        render(<HowItWorksPage />);

        expect(screen.getByRole('heading', { level: 1, name: copy.title })).toBeTruthy();
        for (const title of [copy.loop.title, copy.scope.title, copy.pack.title, copy.timeline.title, copy.tree.title]) {
            expect(screen.getByRole('heading', { level: 2, name: title })).toBeTruthy();
        }
    });
});

describe('HowItWorksPage last block', () => {
    it('sends a guest to the registration dialog on Home', () => {
        render(<HowItWorksPage />);

        fireEvent.click(screen.getByRole('button', { name: en.home.guest.createAccount }));

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/', search: { auth: 'register' } });
    });

    it('sends a signed-in user to their categories instead of the registration', () => {
        mocks.user = { id: 'user-1' };
        render(<HowItWorksPage />);

        expect(screen.queryByRole('button', { name: en.home.guest.createAccount })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: en.home.tree.openCategories }));

        expect(mocks.navigate).toHaveBeenCalledWith({ to: '/categories' });
    });

    it('shows neither button while the current user is still loading', () => {
        mocks.user = undefined;
        mocks.isPending = true;
        render(<HowItWorksPage />);

        expect(screen.queryByRole('button', { name: en.home.guest.createAccount })).toBeNull();
        expect(screen.queryByRole('button', { name: en.home.tree.openCategories })).toBeNull();
    });
});

describe('HowItWorksPage tree', () => {
    it.each(LEVEL_DROPS)('reads the %s drops of a stage as home.tree.drops text', (drops) => {
        render(<HowItWorksPage />);

        expect(screen.getByText(i18next.t('home.tree.drops', { count: drops }))).toBeTruthy();
    });
});
