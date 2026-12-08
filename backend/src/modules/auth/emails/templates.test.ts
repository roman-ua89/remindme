import { describe, expect, it } from 'vitest';

import { confirmEmailChangeTemplate } from './confirm-email-change.js';
import { emailChangedNoticeTemplate } from './email-changed-notice.js';
import { passwordChangedNoticeTemplate } from './password-changed-notice.js';
import { resetPasswordTemplate } from './reset-password.js';
import { verifyEmailTemplate } from './verify-email.js';

const VERIFY_LINK = 'http://localhost:5173/auth/verify-email?token=abc123';
const RESET_LINK = 'http://localhost:5173/auth/reset-password?token=abc123';
const CHANGE_LINK = 'http://localhost:5173/auth/confirm-email-change?token=abc123';
const LOGIN_URL = 'http://localhost:5173/?auth=login';
const LOGO_URL = 'http://localhost:5173/logo192.png';
const VERIFY_PREHEADER = 'Verify your email to finish setting up RemindMe. The link expires in 24 hours.';
const RESET_PREHEADER = 'Reset your RemindMe password. The link expires in 1 hour.';
const CHANGE_PREHEADER = 'Confirm your new email address for RemindMe. The link expires in 24 hours.';
const NOTICE_PREHEADER = 'The email address for your RemindMe account was changed.';
const PASSWORD_NOTICE_PREHEADER = 'The password for your RemindMe account was changed.';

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

describe('confirmEmailChangeTemplate', () => {
    const email = confirmEmailChangeTemplate({ link: CHANGE_LINK, logoUrl: LOGO_URL });

    it('uses the email change subject', () => {
        expect(email.subject).toBe('Confirm your new RemindMe email address');
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(CHANGE_LINK);
        expect(email.html).toContain(CHANGE_LINK);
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
        expect(email.html).toContain('>Confirm new email</a>');
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(CHANGE_PREHEADER);
        expect(email.html.indexOf(CHANGE_PREHEADER)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = confirmEmailChangeTemplate({
            link: 'http://localhost:5173/auth/confirm-email-change?token="<>&',
            logoUrl: LOGO_URL,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });
});

describe('emailChangedNoticeTemplate', () => {
    const notice = emailChangedNoticeTemplate({ newEmail: 'new@example.com', loginUrl: LOGIN_URL, logoUrl: LOGO_URL });

    it('uses the notice subject', () => {
        expect(notice.subject).toBe('Your RemindMe email address was changed');
    });

    it('names the new address in the text and the html', () => {
        expect(notice.text).toContain('changed to new@example.com.');
        expect(notice.html).toContain('changed to new@example.com.');
    });

    it('links the call-to-action to the sign-in page', () => {
        expect(notice.html).toContain(`href="${LOGIN_URL}"`);
        expect(notice.html).toContain('>Sign in to RemindMe</a>');
    });

    it('signs off in the text and the html', () => {
        expect(notice.text).toContain('— The RemindMe team');
        expect(notice.html).toContain('— The RemindMe team');
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = notice.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(NOTICE_PREHEADER);
        expect(notice.html.indexOf(NOTICE_PREHEADER)).toBeLessThan(notice.html.indexOf('<table'));
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(notice.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes the new address in the html', () => {
        const hostile = emailChangedNoticeTemplate({
            newEmail: 'x"<>&@example.com',
            loginUrl: LOGIN_URL,
            logoUrl: LOGO_URL,
        });

        expect(hostile.html).toContain('changed to x&quot;&lt;&gt;&amp;@example.com.');
        expect(hostile.html).not.toContain('x"<>&@example.com');
    });
});

describe('passwordChangedNoticeTemplate', () => {
    const notice = passwordChangedNoticeTemplate({ loginUrl: LOGIN_URL, logoUrl: LOGO_URL });

    it('uses the password notice subject', () => {
        expect(notice.subject).toBe('Your RemindMe password was changed');
    });

    it('says other signed-in devices were signed out, in the text and the html', () => {
        expect(notice.text).toContain('Other signed-in devices have been signed out.');
        expect(notice.html).toContain('Other signed-in devices have been signed out.');
    });

    it('points someone who did not make the change to Forgot password, in the text and the html', () => {
        expect(notice.text).toContain("If you didn't make this change, use Forgot password on the sign-in page");
        expect(notice.html).toContain("If you didn't make this change, use Forgot password on the sign-in page");
    });

    it('links the call-to-action to the sign-in page', () => {
        expect(notice.html).toContain(`href="${LOGIN_URL}"`);
        expect(notice.html).toContain('>Sign in to RemindMe</a>');
    });

    it('signs off in the text and the html', () => {
        expect(notice.text).toContain('— The RemindMe team');
        expect(notice.html).toContain('— The RemindMe team');
    });

    it('shows the security notice eyebrow and the heading in the html', () => {
        expect(notice.html).toContain('>Security notice</p>');
        expect(notice.html).toContain('>Your password was changed</h1>');
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = notice.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(PASSWORD_NOTICE_PREHEADER);
        expect(notice.html.indexOf(PASSWORD_NOTICE_PREHEADER)).toBeLessThan(notice.html.indexOf('<table'));
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(notice.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes the sign-in link in the html', () => {
        const hostile = passwordChangedNoticeTemplate({
            loginUrl: 'http://localhost:5173/?auth=login&x="<>',
            logoUrl: LOGO_URL,
        });

        expect(hostile.html).toContain('href="http://localhost:5173/?auth=login&amp;x=&quot;&lt;&gt;"');
        expect(hostile.html).not.toContain('x="<>');
    });
});
