import { describe, expect, it, vi } from 'vitest';

import { envSchema } from './env.js';

// env.ts also validates process.env when it is imported; give it the required values so that load passes.
vi.hoisted(() => {
    process.env.DATABASE_URL ??= 'postgresql://test:test@localhost:5432/test';
    process.env.JWT_SECRET ??= 'test-secret-at-least-16-chars';
});

const base = {
    DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
    JWT_SECRET: 'test-secret-at-least-16-chars',
};

function mailDriverIssues(input: Record<string, string>) {
    const result = envSchema.safeParse({ ...base, ...input });
    return result.success ? [] : (result.error.flatten().fieldErrors.MAIL_DRIVER ?? []);
}

describe('envSchema MAIL_DRIVER in production', () => {
    it('rejects the default console driver', () => {
        expect(mailDriverIssues({ NODE_ENV: 'production' })).toEqual([
            'MAIL_DRIVER must be resend when NODE_ENV is production',
        ]);
    });

    it('rejects the mailpit driver', () => {
        expect(mailDriverIssues({ NODE_ENV: 'production', MAIL_DRIVER: 'mailpit' })).toHaveLength(1);
    });

    it('accepts resend with an API key', () => {
        expect(
            envSchema.safeParse({ ...base, NODE_ENV: 'production', MAIL_DRIVER: 'resend', RESEND_API_KEY: 're_test' })
                .success,
        ).toBe(true);
    });

    it('keeps console as the default outside production', () => {
        const result = envSchema.safeParse({ ...base, NODE_ENV: 'development' });
        expect(result.success && result.data.MAIL_DRIVER).toBe('console');
    });
});
