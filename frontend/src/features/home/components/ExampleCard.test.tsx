import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ExampleCard } from '@/features/home/components/ExampleCard';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';

const HISTORY_ANSWER = en.home.example.subjects.history.answer;

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const chip = (name: string) => screen.getByRole('radio', { name });

beforeAll(async () => {
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en }, uk: { translation: uk } },
        lng: 'en',
        interpolation: { escapeValue: false },
    });
});

afterEach(cleanup);

describe('ExampleCard', () => {
    it('starts with the term only and does not take the focus', () => {
        render(<ExampleCard />);

        expect(screen.getByRole('heading', { name: 'Act of Declaration of Independence of Ukraine' })).toBeTruthy();
        expect(screen.queryByText(HISTORY_ANSWER)).toBeNull();
        expect(screen.queryByRole('button', { name: 'I remember' })).toBeNull();
        expect(document.activeElement).toBe(document.body);
    });

    it('opens the answer on "Show answer" and moves the focus to it', () => {
        render(<ExampleCard />);

        fireEvent.click(button('Show answer'));

        expect(document.activeElement).toBe(screen.getByText(HISTORY_ANSWER));
        expect(button('Not yet').disabled).toBe(false);
        expect(button('I remember').disabled).toBe(false);
    });

    it.each(['Not yet', 'I remember'])('closes with the same line after "%s", and "Try again" returns to the term', (answer) => {
        render(<ExampleCard />);

        fireEvent.click(button('Show answer'));
        fireEvent.click(button(answer));

        expect(screen.getByText('Your own cards work the same way.')).toBeTruthy();
        expect(screen.getByText(HISTORY_ANSWER)).toBeTruthy();
        expect(document.activeElement).toBe(button('Try again'));

        fireEvent.click(button('Try again'));

        expect(screen.queryByText(HISTORY_ANSWER)).toBeNull();
        expect(document.activeElement).toBe(button('Show answer'));
    });

    it('swaps the example and returns to the term when another subject is picked', () => {
        render(<ExampleCard />);

        fireEvent.click(button('Show answer'));
        fireEvent.click(chip('Biology'));

        expect(chip('Biology').getAttribute('aria-checked')).toBe('true');
        expect(chip('History').getAttribute('aria-checked')).toBe('false');
        expect(screen.getByRole('heading', { name: 'Photosynthesis' })).toBeTruthy();
        expect(button('Show answer')).toBeTruthy();
        expect(screen.queryByText(en.home.example.subjects.biology.answer)).toBeNull();
    });
});
