import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { loginFormSchema, registerFormSchema, resetPasswordFormSchema } from '@/features/auth/schemas';

const VALID = { email: 'user@example.com', password: 'secret' };

const messagesFor = (input: unknown, schema: z.ZodType = loginFormSchema) => {
    const result = schema.safeParse(input);

    return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

const issuesFor = (input: unknown, schema: z.ZodType) => {
    const result = schema.safeParse(input);

    return result.success ? [] : result.error.issues;
};

describe('loginFormSchema', () => {
    it('requires an email', () => {
        expect(messagesFor({ ...VALID, email: '' })).toContain('Email is required');
    });

    it('rejects a malformed email', () => {
        expect(messagesFor({ ...VALID, email: 'not-an-email' })).toContain('Enter a valid email');
    });

    it('trims surrounding spaces from the email and accepts it', () => {
        const parsed = loginFormSchema.parse({ ...VALID, email: '  user@example.com  ' });

        expect(parsed.email).toBe('user@example.com');
    });

    it('rejects an email longer than 100 characters', () => {
        const email = `${'a'.repeat(89)}@example.com`;

        expect(email).toHaveLength(101);
        expect(messagesFor({ ...VALID, email })).toContain('Email must be 100 characters or less');
    });

    it('accepts an email of exactly 100 characters', () => {
        const email = `${'a'.repeat(88)}@example.com`;

        expect(email).toHaveLength(100);
        expect(loginFormSchema.safeParse({ ...VALID, email }).success).toBe(true);
    });

    it('requires a password', () => {
        expect(messagesFor({ ...VALID, password: '' })).toContain('Password is required');
    });

    it('rejects a password longer than 64 characters', () => {
        expect(messagesFor({ ...VALID, password: 'a'.repeat(65) })).toContain('Password must be 64 characters or less');
    });

    // Login keeps the old 64 limit, so passwords set before the 20-character rule still sign in.
    it('accepts a password of exactly 64 characters', () => {
        expect(loginFormSchema.safeParse({ ...VALID, password: 'a'.repeat(64) }).success).toBe(true);
    });

    it('accepts a valid email and password', () => {
        expect(loginFormSchema.safeParse(VALID).success).toBe(true);
    });
});

const REGISTER = { email: 'user@example.com', password: 'secret123', confirmPassword: 'secret123' };

describe('registerFormSchema', () => {
    it('accepts matching passwords', () => {
        expect(registerFormSchema.safeParse(REGISTER).success).toBe(true);
    });

    it('rejects a confirm password that differs from the password, on the confirm field', () => {
        expect(issuesFor({ ...REGISTER, confirmPassword: 'secret124' }, registerFormSchema)).toContainEqual(
            expect.objectContaining({ message: 'Passwords do not match', path: ['confirmPassword'] }),
        );
    });

    it('requires the confirm password', () => {
        expect(messagesFor({ ...REGISTER, confirmPassword: '' }, registerFormSchema)).toContain('Confirm your password');
    });

    it('rejects a password shorter than 6 characters', () => {
        expect(messagesFor({ ...REGISTER, password: 'short', confirmPassword: 'short' }, registerFormSchema)).toContain(
            'Password must be at least 6 characters',
        );
    });

    it('accepts passwords of exactly 6 and 20 characters', () => {
        for (const password of ['a'.repeat(6), 'a'.repeat(20)]) {
            expect(registerFormSchema.safeParse({ ...REGISTER, password, confirmPassword: password }).success).toBe(true);
        }
    });

    it('rejects a password longer than 20 characters', () => {
        const password = 'a'.repeat(21);

        expect(messagesFor({ ...REGISTER, password, confirmPassword: password }, registerFormSchema)).toContain(
            'Password must be 20 characters or less',
        );
    });

    // bcrypt ignores everything after 72 bytes, so every password accepted must fit in them.
    it.each([
        ['20 Cyrillic letters, 2 bytes each', 'п'.repeat(20)],
        ['20 CJK characters, 3 bytes each', '中'.repeat(20)],
        ['18 emoji, 4 bytes each', '😀'.repeat(18)],
    ])('accepts %s, which fit in bcrypt’s 72 bytes', (_case, password) => {
        expect(registerFormSchema.safeParse({ ...REGISTER, password, confirmPassword: password }).success).toBe(true);
        expect(new TextEncoder().encode(password).length).toBeLessThanOrEqual(72);
    });

    it('rejects 19 emoji: under 20 characters, but 76 bytes, past what bcrypt reads', () => {
        const password = '😀'.repeat(19);

        expect(messagesFor({ ...REGISTER, password, confirmPassword: password }, registerFormSchema)).toContain(
            'Password is too long: emoji count as more than one character',
        );
    });
});

const RESET = { password: 'secret123', confirmPassword: 'secret123' };

describe('resetPasswordFormSchema', () => {
    it('accepts matching passwords', () => {
        expect(resetPasswordFormSchema.safeParse(RESET).success).toBe(true);
    });

    it('rejects a confirm password that differs from the password, on the confirm field', () => {
        expect(issuesFor({ ...RESET, confirmPassword: 'secret124' }, resetPasswordFormSchema)).toContainEqual(
            expect.objectContaining({ message: 'Passwords do not match', path: ['confirmPassword'] }),
        );
    });

    it('requires the confirm password', () => {
        expect(messagesFor({ ...RESET, confirmPassword: '' }, resetPasswordFormSchema)).toContain('Confirm your password');
    });

    it('applies the same 6–20 character rule as registration', () => {
        expect(messagesFor({ password: 'short', confirmPassword: 'short' }, resetPasswordFormSchema)).toContain(
            'Password must be at least 6 characters',
        );
        expect(messagesFor({ password: 'a'.repeat(21), confirmPassword: 'a'.repeat(21) }, resetPasswordFormSchema)).toContain(
            'Password must be 20 characters or less',
        );
    });
});
