import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { canSendFeedback } from '@remindme/contracts/feedback';

import { createFeedbackFormSchema } from '@/features/feedback/schemas';

const GUEST_SCHEMA = createFeedbackFormSchema(true);
const SIGNED_IN_SCHEMA = createFeedbackFormSchema(false);

const VALID = { type: 'idea', title: 'Dark mode', message: 'Please add a dark theme.', email: 'guest@example.com' };

const messagesFor = (input: unknown, schema: z.ZodType) => {
    const result = schema.safeParse(input);

    return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe('createFeedbackFormSchema for a guest', () => {
    it('accepts a complete message', () => {
        expect(GUEST_SCHEMA.safeParse(VALID).success).toBe(true);
    });

    it('requires an email', () => {
        expect(messagesFor({ ...VALID, email: '' }, GUEST_SCHEMA)).toContain('auth.validation.emailRequired');
    });

    it('rejects a malformed email', () => {
        expect(messagesFor({ ...VALID, email: 'not-an-email' }, GUEST_SCHEMA)).toContain('auth.validation.emailInvalid');
    });

    it('trims the email', () => {
        const result = GUEST_SCHEMA.safeParse({ ...VALID, email: '  guest@example.com  ' });

        expect(result.success && result.data.email).toBe('guest@example.com');
    });
});

describe('createFeedbackFormSchema for a signed-in user', () => {
    it('accepts a message without an email, since the account email is used', () => {
        expect(SIGNED_IN_SCHEMA.safeParse({ type: 'bug', title: 'Crash', message: 'It fails on save.', email: '' }).success).toBe(true);
    });

    it('does not check the email field at all', () => {
        expect(SIGNED_IN_SCHEMA.safeParse({ ...VALID, email: 'nope' }).success).toBe(true);
    });
});

describe('feedback title', () => {
    it('rejects a blank subject after trimming', () => {
        expect(messagesFor({ ...VALID, title: '   ' }, GUEST_SCHEMA)).toContain('feedback.validation.subjectRequired');
    });

    it('accepts a subject of exactly 3 characters', () => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, title: 'abc' }).success).toBe(true);
    });

    it('rejects a subject shorter than 3 characters', () => {
        expect(messagesFor({ ...VALID, title: 'ab' }, GUEST_SCHEMA)).toContain('feedback.validation.subjectTooShort');
    });

    it('counts the subject after trimming, so padding does not reach the minimum', () => {
        expect(messagesFor({ ...VALID, title: '  ab  ' }, GUEST_SCHEMA)).toContain('feedback.validation.subjectTooShort');
    });

    it('accepts a subject of exactly 80 characters', () => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, title: 'a'.repeat(80) }).success).toBe(true);
    });

    it('rejects a subject longer than 80 characters', () => {
        expect(messagesFor({ ...VALID, title: 'a'.repeat(81) }, GUEST_SCHEMA)).toContain('feedback.validation.subjectTooLong');
    });
});

describe('feedback message', () => {
    it('rejects a blank message after trimming', () => {
        expect(messagesFor({ ...VALID, message: '\n  ' }, GUEST_SCHEMA)).toContain('feedback.validation.messageRequired');
    });

    it('accepts a message of exactly 5 characters', () => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, message: 'abcde' }).success).toBe(true);
    });

    it('rejects a message shorter than 5 characters', () => {
        expect(messagesFor({ ...VALID, message: 'abcd' }, GUEST_SCHEMA)).toContain('feedback.validation.messageTooShort');
    });

    it('counts the message after trimming, so padding does not reach the minimum', () => {
        expect(messagesFor({ ...VALID, message: '  abcd\n' }, GUEST_SCHEMA)).toContain('feedback.validation.messageTooShort');
    });

    it('accepts a message of exactly 2000 characters', () => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, message: 'a'.repeat(2000) }).success).toBe(true);
    });

    it('rejects a message longer than 2000 characters', () => {
        expect(messagesFor({ ...VALID, message: 'a'.repeat(2001) }, GUEST_SCHEMA)).toContain('feedback.validation.messageTooLong');
    });
});

describe('feedback type', () => {
    it.each(['idea', 'bug', 'other'])('accepts %s', (type) => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, type }).success).toBe(true);
    });

    it('rejects any other type', () => {
        expect(GUEST_SCHEMA.safeParse({ ...VALID, type: 'praise' }).success).toBe(false);
    });
});

describe('canSendFeedback (Send button unlock, shared with the admin reply form)', () => {
    it('unlocks at exactly 3 subject and 5 message characters', () => {
        expect(canSendFeedback('abc', 'abcde')).toBe(true);
    });

    it('stays locked when the subject is 2 characters', () => {
        expect(canSendFeedback('ab', 'abcde')).toBe(false);
    });

    it('stays locked when the message is 4 characters', () => {
        expect(canSendFeedback('abc', 'abcd')).toBe(false);
    });

    it('counts the subject and message after trimming', () => {
        expect(canSendFeedback('  ab  ', 'abcde')).toBe(false);
        expect(canSendFeedback('abc', '    abcd\n')).toBe(false);
        expect(canSendFeedback('  abc  ', '  abcde  ')).toBe(true);
    });

    it('stays locked while the fields are empty or only spaces', () => {
        expect(canSendFeedback('', '')).toBe(false);
        expect(canSendFeedback('   ', '     ')).toBe(false);
    });

    it('agrees with the form schema on the subject and message rules', () => {
        const cases: Array<[string, string]> = [
            ['ab', 'abcde'],
            ['abc', 'abcd'],
            ['abc', 'abcde'],
            ['  ab  ', '  abcde  '],
            ['   ', 'hello'],
        ];

        for (const [title, message] of cases) {
            expect(canSendFeedback(title, message)).toBe(SIGNED_IN_SCHEMA.safeParse({ type: 'idea', title, message, email: '' }).success);
        }
    });
});
