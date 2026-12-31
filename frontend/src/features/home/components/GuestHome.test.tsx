import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { GuestHome } from '@/features/home/components/GuestHome';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const mocks = vi.hoisted(() => ({ navigate: vi.fn() }));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

const setReducedMotion = (matches: boolean) => {
    window.matchMedia = vi.fn().mockReturnValue({ matches });
};

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en }, uk: { translation: uk } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

beforeEach(() => {
    mocks.navigate.mockReset();
    setReducedMotion(false);
});
afterEach(cleanup);

describe('GuestHome hero "See how it works"', () => {
    it('scrolls to the steps on the first and on the second click, without navigating', () => {
        render(<GuestHome />);
        const steps = document.getElementById('how-it-works') as HTMLElement;
        steps.scrollIntoView = vi.fn();

        fireEvent.click(button(en.home.guest.seeHowItWorks));
        expect(steps.scrollIntoView).toHaveBeenCalledTimes(1);
        expect(steps.scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'smooth' });

        fireEvent.click(button(en.home.guest.seeHowItWorks));
        expect(steps.scrollIntoView).toHaveBeenCalledTimes(2);
        expect(mocks.navigate).not.toHaveBeenCalled();
    });

    it('scrolls at once when the user prefers reduced motion', () => {
        setReducedMotion(true);
        render(<GuestHome />);
        const steps = document.getElementById('how-it-works') as HTMLElement;
        steps.scrollIntoView = vi.fn();

        fireEvent.click(button(en.home.guest.seeHowItWorks));
        expect(steps.scrollIntoView).toHaveBeenLastCalledWith({ behavior: 'instant' });
    });
});
