import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { createDeleteAccountFormSchema, createEmailChangeFormSchema, profileFormSchema } from '@/features/account/schemas';

const CURRENT_EMAIL = 'anna@example.com';

const messagesFor = (input: unknown, schema: z.ZodType) => {
    const result = schema.safeParse(input);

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

    it('rejects a name longer than 100 characters', () => {
        expect(messagesFor({ displayName: 'a'.repeat(101) }, profileFormSchema)).toContain('Display name must be 100 characters or less');
    });
});

describe('createEmailChangeFormSchema', () => {
    const schema = createEmailChangeFormSchema(CURRENT_EMAIL);
    const VALID = { newEmail: 'anna.k@newmail.com', currentPassword: 'password123' };

    it('accepts a different valid address with a password', () => {
        expect(schema.safeParse(VALID).success).toBe(true);
    });

    it('rejects the current address', () => {
        expect(messagesFor({ ...VALID, newEmail: CURRENT_EMAIL }, schema)).toContain('That is already your email address');
    });

    it('rejects the current address in a different letter case', () => {
        expect(messagesFor({ ...VALID, newEmail: 'Anna@Example.com' }, schema)).toContain('That is already your email address');
    });

    it('rejects a malformed address', () => {
        expect(messagesFor({ ...VALID, newEmail: 'not-an-email' }, schema)).toContain('Enter a valid email');
    });

    it('requires the current password', () => {
        expect(messagesFor({ ...VALID, currentPassword: '' }, schema)).toContain('Password is required');
    });
});

describe('createDeleteAccountFormSchema', () => {
    const schema = createDeleteAccountFormSchema(CURRENT_EMAIL);

    it('accepts the account email typed in any case, with surrounding spaces', () => {
        expect(messagesFor({ currentPassword: 'secret', confirmEmail: '  Anna@Example.com ' }, schema)).toEqual([]);
    });

    it('rejects an email that is not the account email', () => {
        expect(messagesFor({ currentPassword: 'secret', confirmEmail: 'anna@example.org' }, schema)).toEqual(['Type your email exactly as shown']);
    });

    it('requires the password and the email', () => {
        expect(messagesFor({ currentPassword: '', confirmEmail: '' }, schema)).toEqual(
            expect.arrayContaining(['Password is required', 'Type your email to confirm']),
        );
    });
});
