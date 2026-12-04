import { describe, expect, it } from 'vitest';

import { resetPasswordTemplate } from './reset-password.js';
import { verifyEmailTemplate } from './verify-email.js';

const VERIFY_LINK = 'http://localhost:5173/auth/verify-email?token=abc123';
const RESET_LINK = 'http://localhost:5173/auth/reset-password?token=abc123';
const LOGO_URL = 'http://localhost:5173/logo192.png';
const VERIFY_PREHEADER = 'Verify your email to finish setting up RemindMe. The link expires in 24 hours.';
const RESET_PREHEADER = 'Reset your RemindMe password. The link expires in 1 hour.';

describe('verifyEmailTemplate', () => {
    const email = verifyEmailTemplate({ link: VERIFY_LINK, logoUrl: LOGO_URL });

    it('uses the verification subject', () => {
        expect(email.subject).toBe('Verify your email for RemindMe');
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(VERIFY_LINK);
        expect(email.html).toContain(VERIFY_LINK);
    });

    it('states the 24 hour expiry', () => {
        expect(email.text).toContain('This link expires in 24 hours.');
        expect(email.html).toContain('This link expires in 24 hours.');
    });

    it('signs off in the text and the html', () => {
        expect(email.text).toContain('— The RemindMe team');
        expect(email.html).toContain('— The RemindMe team');
    });

    it('renders the call-to-action as the accent pill button', () => {
        expect(email.html).toContain('<td bgcolor="#A65D45"');
        expect(email.html).toContain('>Verify your email</a>');
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(VERIFY_PREHEADER);
        expect(email.html.indexOf(VERIFY_PREHEADER)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(email.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = verifyEmailTemplate({
            link: 'http://localhost:5173/auth/verify-email?token="<>&',
            logoUrl: LOGO_URL,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });

    it('escapes a logo URL containing HTML special characters in the html', () => {
        const hostile = verifyEmailTemplate({ link: VERIFY_LINK, logoUrl: 'http://localhost:5173/logo192.png?x="<>&' });

        expect(hostile.html).toContain('src="http://localhost:5173/logo192.png?x=&quot;&lt;&gt;&amp;"');
        expect(hostile.html).not.toContain('x="<>&');
    });
});

describe('resetPasswordTemplate', () => {
    const email = resetPasswordTemplate({ link: RESET_LINK, logoUrl: LOGO_URL });

    it('uses the reset subject', () => {
        expect(email.subject).toBe('Reset your RemindMe password');
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(RESET_LINK);
        expect(email.html).toContain(RESET_LINK);
    });

    it('states the 1 hour expiry', () => {
        expect(email.text).toContain('This link expires in 1 hour.');
        expect(email.html).toContain('This link expires in 1 hour.');
        expect(email.text).not.toContain('24 hours');
    });

    it('signs off in the text and the html', () => {
        expect(email.text).toContain('— The RemindMe team');
        expect(email.html).toContain('— The RemindMe team');
    });

    it('renders the call-to-action as the accent pill button', () => {
        expect(email.html).toContain('<td bgcolor="#A65D45"');
        expect(email.html).toContain('>Reset your password</a>');
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(RESET_PREHEADER);
        expect(email.html.indexOf(RESET_PREHEADER)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(email.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = resetPasswordTemplate({
            link: 'http://localhost:5173/auth/reset-password?token="<>&',
            logoUrl: LOGO_URL,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });

    it('escapes a logo URL containing HTML special characters in the html', () => {
        const hostile = resetPasswordTemplate({
            link: RESET_LINK,
            logoUrl: 'http://localhost:5173/logo192.png?x="<>&',
        });

        expect(hostile.html).toContain('src="http://localhost:5173/logo192.png?x=&quot;&lt;&gt;&amp;"');
        expect(hostile.html).not.toContain('x="<>&');
    });
});
