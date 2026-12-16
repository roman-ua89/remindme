import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { changePasswordFormSchema, createDeleteAccountFormSchema, createEmailChangeFormSchema, profileFormSchema } from '@/features/account/schemas';

const CURRENT_EMAIL = 'anna@example.com';

// Change password checks the common-password list, which is async, so every check here parses with parseAsync.
const messagesFor = async (input: unknown, schema: z.ZodType) => {
    const result = await schema.safeParseAsync(input);

    return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('profileFormSchema', () => {
    it('allows an empty display name and stores it as null', () => {
        const result = profileFormSchema.safeParse({ displayName: '' });

        expect(result.success).toBe(true);
        expect(result.success && result.data.displayName).toBeNull();
    });

    it('treats a name of only spaces as empty', () => {
        const result = profileFormSchema.safeParse({ displayName: '   ' });

        expect(result.success && result.data.displayName).toBeNull();
    });

    it('trims surrounding spaces from the name', () => {
        const result = profileFormSchema.safeParse({ displayName: '  Anna Kovalenko  ' });

        expect(result.success && result.data.displayName).toBe('Anna Kovalenko');
    });

    it('accepts a name of exactly 100 characters', () => {
        expect(profileFormSchema.safeParse({ displayName: 'a'.repeat(100) }).success).toBe(true);
    });

    it('rejects a name longer than 100 characters', async () => {
        expect(await messagesFor({ displayName: 'a'.repeat(101) }, profileFormSchema)).toContain('Display name must be 100 characters or less');
    });
});

describe('createEmailChangeFormSchema', () => {
    const schema = createEmailChangeFormSchema(CURRENT_EMAIL);
    const VALID = { newEmail: 'anna.k@newmail.com', currentPassword: 'password123' };

    it('accepts a different valid address with a password', async () => {
        expect((await schema.safeParseAsync(VALID)).success).toBe(true);
    });

    it('rejects the current address', async () => {
        expect(await messagesFor({ ...VALID, newEmail: CURRENT_EMAIL }, schema)).toContain('That is already your email address');
    });

    it('rejects the current address in a different letter case', async () => {
        expect(await messagesFor({ ...VALID, newEmail: 'Anna@Example.com' }, schema)).toContain('That is already your email address');
    });

    it('rejects a malformed address', async () => {
        expect(await messagesFor({ ...VALID, newEmail: 'not-an-email' }, schema)).toContain('Enter a valid email');
    });

    it('requires the current password to be at least 6 characters', async () => {
        expect(await messagesFor({ ...VALID, currentPassword: '' }, schema)).toContain('Password must be at least 6 characters');
    });
});

describe('createDeleteAccountFormSchema', () => {
    const schema = createDeleteAccountFormSchema(CURRENT_EMAIL);

    it('accepts the account email typed in any case, with surrounding spaces', async () => {
        expect(await messagesFor({ currentPassword: 'secret', confirmEmail: '  Anna@Example.com ' }, schema)).toEqual([]);
    });

    it('rejects an email that is not the account email', async () => {
        expect(await messagesFor({ currentPassword: 'secret', confirmEmail: 'anna@example.org' }, schema)).toEqual([
            'Type your email exactly as shown',
        ]);
    });

    it('requires the password (at least 6 characters) and the email', async () => {
        expect(await messagesFor({ currentPassword: '', confirmEmail: '' }, schema)).toEqual(
            expect.arrayContaining(['Password must be at least 6 characters', 'Type your email to confirm']),
        );
    });
});

describe('change password', () => {
    const VALID = { currentPassword: 'old-pass', newPassword: 'new-pass1', confirmPassword: 'new-pass1' };

    /** The message and field path of each issue, so a test can check which field shows it. */
    const issuesFor = async (input: unknown) => {
        const result = await changePasswordFormSchema.safeParseAsync(input);

        return result.success ? [] : result.error.issues.map((issue) => ({ message: issue.message, path: issue.path }));
    };

    it('accepts a new password that matches its confirmation and differs from the current one', async () => {
        expect(await issuesFor(VALID)).toEqual([]);
    });

    it('rejects a confirmation that does not match, under the confirmation field', async () => {
        expect(await issuesFor({ ...VALID, confirmPassword: 'new-pass2' })).toEqual([
            { message: 'Passwords do not match', path: ['confirmPassword'] },
        ]);
    });

    it('rejects a new password equal to the current one, under the new password field', async () => {
        expect(await issuesFor({ currentPassword: 'same-pass', newPassword: 'same-pass', confirmPassword: 'same-pass' })).toEqual([
            { message: 'New password must be different from the current one', path: ['newPassword'] },
        ]);
    });

    it('reports a new password equal to the current one before the confirmation is filled', async () => {
        expect(await issuesFor({ currentPassword: 'same-pass', newPassword: 'same-pass', confirmPassword: '' })).toEqual([
            { message: 'Confirm your password', path: ['confirmPassword'] },
            { message: 'New password must be different from the current one', path: ['newPassword'] },
        ]);
    });

    it('reports a mismatched confirmation while the current password is still empty', async () => {
        expect(await issuesFor({ currentPassword: '', newPassword: 'new-pass1', confirmPassword: 'new-pass2' })).toEqual([
            { message: 'Password must be at least 6 characters', path: ['currentPassword'] },
            { message: 'Passwords do not match', path: ['confirmPassword'] },
        ]);
    });

    it('rejects a new password shorter than 6 characters', async () => {
        expect(await issuesFor({ currentPassword: 'old-pass', newPassword: 'abc', confirmPassword: 'abc' })).toEqual([
            { message: 'Password must be at least 6 characters', path: ['newPassword'] },
        ]);
    });

    it('refuses a common new password, under the new password field', async () => {
        expect(await issuesFor({ currentPassword: 'old-pass', newPassword: 'password', confirmPassword: 'password' })).toEqual([
            { message: 'This password is too common. Choose a different one.', path: ['newPassword'] },
        ]);
    });

    it('does not check the current password against the common-password list', async () => {
        expect(await issuesFor({ currentPassword: 'password', newPassword: 'new-pass1', confirmPassword: 'new-pass1' })).toEqual([]);
    });
});
