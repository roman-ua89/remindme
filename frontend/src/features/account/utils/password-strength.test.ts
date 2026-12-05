import { describe, expect, it } from 'vitest';

import { getPasswordStrength } from '@/features/account/utils/password-strength';

describe('getPasswordStrength', () => {
    it('labels a password under 6 characters "Too short" with score 1', () => {
        expect(getPasswordStrength('Ab1!x')).toEqual({ score: 1, label: 'Too short' });
    });

    it('stops counting "Too short" at 6 characters', () => {
        expect(getPasswordStrength('Ab1!xy')).toEqual({ score: 2, label: 'Fair' });
    });

    it('scores a single lowercase class under 10 characters as Weak', () => {
        expect(getPasswordStrength('abcdefgh')).toEqual({ score: 1, label: 'Weak' });
    });

    it('adds a point for 10 characters', () => {
        expect(getPasswordStrength('abcdefghij')).toEqual({ score: 2, label: 'Fair' });
    });

    it('adds a point for 2 character classes', () => {
        expect(getPasswordStrength('abcdef12')).toEqual({ score: 2, label: 'Fair' });
    });

    it('adds a point for 12 characters with 3 classes, but not for 11', () => {
        expect(getPasswordStrength('Abcdefgh123')).toEqual({ score: 3, label: 'Good' });
        expect(getPasswordStrength('Abcdefgh1234')).toEqual({ score: 4, label: 'Strong' });
    });

    it('reaches Good with 10 characters and 2 classes', () => {
        expect(getPasswordStrength('abcdef1234')).toEqual({ score: 3, label: 'Good' });
    });

    it('reaches Strong with 12 characters and 3 classes', () => {
        expect(getPasswordStrength('Abcdef123456')).toEqual({ score: 4, label: 'Strong' });
    });

    it('scores Cyrillic passwords like Latin ones of the same shape', () => {
        // 11 characters, lowercase Cyrillic and digits: 10+ and 2 classes, score 3, as abcdef12345 scores.
        expect(getPasswordStrength('пароль12345')).toEqual(getPasswordStrength('abcdef12345'));
        expect(getPasswordStrength('пароль12345')).toEqual({ score: 3, label: 'Good' });
    });

    it('caps a common password at Weak, even when it would otherwise score higher', () => {
        expect(getPasswordStrength('password123')).toEqual({ score: 1, label: 'Weak' });
        expect(getPasswordStrength('Password123')).toEqual({ score: 1, label: 'Weak' });
    });

    it('caps a single repeated character at Weak', () => {
        expect(getPasswordStrength('aaaaaaaaaaaa')).toEqual({ score: 1, label: 'Weak' });
        expect(getPasswordStrength('1111111111')).toEqual({ score: 1, label: 'Weak' });
    });
});
