import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import en from './locales/en';
import uk from './locales/uk';
import { translateApiMessage, translateMessage } from './translate';

beforeAll(async () => {
    await i18next.init({ resources: { en: { translation: en }, uk: { translation: uk } }, lng: 'uk', fallbackLng: 'en' });
});

describe('translateApiMessage', () => {
    it('shows the Ukrainian text for a known messageKey', () => {
        expect(translateApiMessage({ message: 'Invalid email or password', messageKey: 'auth.invalid_credentials' })).toBe(
            'Неправильна електронна адреса або пароль',
        );
    });

    it('keeps the server’s English when there is no messageKey', () => {
        expect(translateApiMessage({ message: 'Category name is taken' })).toBe('Category name is taken');
    });

    it('keeps the server’s English when the messageKey has no entry', () => {
        expect(translateApiMessage({ message: 'Something new', messageKey: 'auth.not_translated_yet' })).toBe('Something new');
    });
});

describe('translateMessage', () => {
    it('translates a translation key', () => {
        expect(translateMessage('common.cancel')).toBe('Скасувати');
    });

    it('keeps text that is not a key', () => {
        expect(translateMessage('Email is required')).toBe('Email is required');
    });
});
