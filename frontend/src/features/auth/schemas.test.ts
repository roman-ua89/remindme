import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { loginFormSchema, registerFormSchema, resetPasswordFormSchema } from '@/features/auth/schemas';

const VALID = { email: 'user@example.com', password: 'secret' };

// Create account and reset check the common-password list, which is async, so they are parsed with parseAsync (zod throws on a sync parse).
const messagesFor = async (input: unknown, schema: z.ZodType = loginFormSchema) => {
    const result = await schema.safeParseAsync(input);

    return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

const issuesFor = async (input: unknown, schema: z.ZodType) => {
    const result = await schema.safeParseAsync(input);

    return result.success ? [] : result.error.issues;
};

describe('loginFormSchema', () => {
    it('requires an email', async () => {
        expect(await messagesFor({ ...VALID, email: '' })).toContain('Email is required');
    });

    it('rejects a malformed email', async () => {
        expect(await messagesFor({ ...VALID, email: 'not-an-email' })).toContain('Enter a valid email');
    });

    it('trims surrounding spaces from the email and accepts it', () => {
        const parsed = loginFormSchema.parse({ ...VALID, email: '  user@example.com  ' });

        expect(parsed.email).toBe('user@example.com');
    });

    it('rejects an email longer than 100 characters', async () => {
        const email = `${'a'.repeat(89)}@example.com`;

        expect(email).toHaveLength(101);
        expect(await messagesFor({ ...VALID, email })).toContain('Email must be 100 characters or less');
    });

    it('accepts an email of exactly 100 characters', () => {
        const email = `${'a'.repeat(88)}@example.com`;

        expect(email).toHaveLength(100);
        expect(loginFormSchema.safeParse({ ...VALID, email }).success).toBe(true);
    });

    it('requires a password of at least 6 characters', async () => {
        expect(await messagesFor({ ...VALID, password: '' })).toContain('Password must be at least 6 characters');
    });

    it('rejects a password longer than 20 characters', async () => {
        expect(await messagesFor({ ...VALID, password: 'a'.repeat(21) })).toContain('Password must be 20 characters or less');
    });

    // Sign-in uses the same 6–20 rule as setting a password, so every password the app accepts can be typed back in.
    it('accepts passwords of exactly 6 and 20 characters', () => {
        for (const password of ['a'.repeat(6), 'a'.repeat(20)]) {
            expect(loginFormSchema.safeParse({ ...VALID, password }).success).toBe(true);
        }
    });

    it('accepts a valid email and password', () => {
        expect(loginFormSchema.safeParse(VALID).success).toBe(true);
    });

    // Sign-in only matches the stored hash, so an account whose password is on the list still gets in.
    it('does not check the common-password list at sign-in', async () => {
        expect(await messagesFor({ ...VALID, password: 'password' })).toEqual([]);
    });
});

// "secret123" is on the common-password list, so the valid fixture uses a password that is not.
const REGISTER = { email: 'user@example.com', password: 'new-pass1', confirmPassword: 'new-pass1' };

describe('registerFormSchema', () => {
    it('accepts matching passwords', async () => {
        expect((await registerFormSchema.safeParseAsync(REGISTER)).success).toBe(true);
    });

    it('rejects a confirm password that differs from the password, on the confirm field', async () => {
        expect(await issuesFor({ ...REGISTER, confirmPassword: 'secret124' }, registerFormSchema)).toContainEqual(
            expect.objectContaining({ message: 'Passwords do not match', path: ['confirmPassword'] }),
        );
    });

    it('requires the confirm password', async () => {
        expect(await messagesFor({ ...REGISTER, confirmPassword: '' }, registerFormSchema)).toContain('Confirm your password');
    });

    it('rejects a password shorter than 6 characters', async () => {
        expect(await messagesFor({ ...REGISTER, password: 'short', confirmPassword: 'short' }, registerFormSchema)).toContain(
            'Password must be at least 6 characters',
        );
    });

    it('accepts passwords of exactly 6 and 20 characters', async () => {
        for (const password of ['a'.repeat(6), 'a'.repeat(20)]) {
            expect((await registerFormSchema.safeParseAsync({ ...REGISTER, password, confirmPassword: password })).success).toBe(true);
        }
    });

    it('rejects a password longer than 20 characters', async () => {
        const password = 'a'.repeat(21);

        expect(await messagesFor({ ...REGISTER, password, confirmPassword: password }, registerFormSchema)).toContain(
            'Password must be 20 characters or less',
        );
    });

    // bcrypt ignores everything after 72 bytes, so every password accepted must fit in them.
    it.each([
        ['20 Cyrillic letters, 2 bytes each', 'п'.repeat(20)],
        ['20 CJK characters, 3 bytes each', '中'.repeat(20)],
        ['18 emoji, 4 bytes each', '😀'.repeat(18)],
    ])('accepts %s, which fit in bcrypt’s 72 bytes', async (_case, password) => {
        expect((await registerFormSchema.safeParseAsync({ ...REGISTER, password, confirmPassword: password })).success).toBe(true);
        expect(new TextEncoder().encode(password).length).toBeLessThanOrEqual(72);
    });

    it('rejects 19 emoji: under 20 characters, but 76 bytes, past what bcrypt reads', async () => {
        const password = '😀'.repeat(19);

        expect(await messagesFor({ ...REGISTER, password, confirmPassword: password }, registerFormSchema)).toContain(
            'Password is too long: emoji count as more than one character',
        );
    });
});

const RESET = { password: 'new-pass1', confirmPassword: 'new-pass1' };

describe('resetPasswordFormSchema', () => {
    it('accepts matching passwords', async () => {
        expect((await resetPasswordFormSchema.safeParseAsync(RESET)).success).toBe(true);
    });

    it('rejects a confirm password that differs from the password, on the confirm field', async () => {
        expect(await issuesFor({ ...RESET, confirmPassword: 'secret124' }, resetPasswordFormSchema)).toContainEqual(
            expect.objectContaining({ message: 'Passwords do not match', path: ['confirmPassword'] }),
        );
    });

    it('requires the confirm password', async () => {
        expect(await messagesFor({ ...RESET, confirmPassword: '' }, resetPasswordFormSchema)).toContain('Confirm your password');
    });

    it('applies the same 6–20 character rule as registration', async () => {
        expect(await messagesFor({ password: 'short', confirmPassword: 'short' }, resetPasswordFormSchema)).toContain(
            'Password must be at least 6 characters',
        );
        expect(await messagesFor({ password: 'a'.repeat(21), confirmPassword: 'a'.repeat(21) }, resetPasswordFormSchema)).toContain(
            'Password must be 20 characters or less',
        );
    });
});

const COMMON_MESSAGE = 'This password is too common. Choose a different one.';

describe('common-password check on create account and reset', () => {
    it('refuses a common password on the password field of create account', async () => {
        expect(await issuesFor({ ...REGISTER, password: 'password', confirmPassword: 'password' }, registerFormSchema)).toContainEqual(
            expect.objectContaining({ message: COMMON_MESSAGE, path: ['password'] }),
        );
    });

    it('refuses a common password typed with capitals, as the API does', async () => {
        expect(await messagesFor({ ...REGISTER, password: 'Password1', confirmPassword: 'Password1' }, registerFormSchema)).toContain(COMMON_MESSAGE);
    });

    it('refuses a common password on reset', async () => {
        expect(await messagesFor({ password: 'qwerty123', confirmPassword: 'qwerty123' }, resetPasswordFormSchema)).toContain(COMMON_MESSAGE);
    });

    it('accepts a password that only contains a common word', async () => {
        expect(await messagesFor({ ...REGISTER, password: 'password-is-unique', confirmPassword: 'password-is-unique' }, registerFormSchema)).toEqual(
            [],
        );
    });

    it('shows only the length message for a password that is too short and also on the list', async () => {
        expect(await messagesFor({ ...REGISTER, password: 'short', confirmPassword: 'short' }, registerFormSchema)).toEqual([
            'Password must be at least 6 characters',
        ]);
    });
});
