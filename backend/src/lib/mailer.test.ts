import { describe, expect, it, vi } from 'vitest';

import { buildAppAssetUrl, buildAppLink, parseMailbox } from './mailer.js';

// mailer.ts validates env when it is imported. buildAppLink takes its base URL as an argument, so a stub is enough here.
vi.mock('../config/env.js', () => ({
    env: {
        MAIL_DRIVER: 'console',
        MAIL_FROM: 'RemindMe <onboarding@resend.dev>',
        APP_URL: 'http://localhost:5173',
        RESEND_API_KEY: undefined,
    },
}));

describe('buildAppLink', () => {
    it('appends the token as the token query parameter', () => {
        expect(buildAppLink('http://localhost:5173', '/auth/reset-password', 'abc123')).toBe(
            'http://localhost:5173/auth/reset-password?token=abc123',
        );
    });

    it('does not double the slash when the base URL ends with one', () => {
        expect(buildAppLink('https://remindme.example/', '/auth/reset-password', 'abc123')).toBe(
            'https://remindme.example/auth/reset-password?token=abc123',
        );
    });

    it('encodes the token', () => {
        expect(buildAppLink('http://localhost:5173', '/auth/reset-password', 'a+b/c d')).toBe(
            'http://localhost:5173/auth/reset-password?token=a%2Bb%2Fc+d',
        );
    });
});

describe('buildAppAssetUrl', () => {
    it('appends the path to the base URL', () => {
        expect(buildAppAssetUrl('https://remindme.example', '/logo192.png')).toBe(
            'https://remindme.example/logo192.png',
        );
    });

    it('does not double the slash when the base URL ends with one', () => {
        expect(buildAppAssetUrl('https://remindme.example/', '/logo192.png')).toBe(
            'https://remindme.example/logo192.png',
        );
    });

    it('adds no query string', () => {
        expect(buildAppAssetUrl('http://localhost:5173', '/logo192.png')).toBe('http://localhost:5173/logo192.png');
    });
});

describe('parseMailbox', () => {
    it('splits a display name and address', () => {
        expect(parseMailbox('RemindMe <onboarding@resend.dev>')).toEqual({
            Name: 'RemindMe',
            Email: 'onboarding@resend.dev',
        });
    });

    it('strips quotes around the display name', () => {
        expect(parseMailbox('"Remind Me" <a@b.test>')).toEqual({ Name: 'Remind Me', Email: 'a@b.test' });
    });

    it('returns a bare address without a name', () => {
        expect(parseMailbox(' a@b.test ')).toEqual({ Email: 'a@b.test' });
        expect(parseMailbox('<a@b.test>')).toEqual({ Email: 'a@b.test' });
    });
});
