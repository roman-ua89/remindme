import type { Language } from '@remindme/contracts/auth';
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

/** Each template runs once per interface language; the name shows in the test titles. */
const LANGUAGES: Array<{ name: string; language: Language }> = [
    { name: 'English', language: 'en' },
    { name: 'Ukrainian', language: 'uk' },
];

const VERIFY_COPY: Record<
    Language,
    { subject: string; preheader: string; expiry: string; button: string; signOff: string }
> = {
    en: {
        subject: 'Verify your email for RemindMe',
        preheader: 'Verify your email to finish setting up RemindMe. The link expires in 24 hours.',
        expiry: 'This link expires in 24 hours.',
        button: 'Verify your email',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Підтвердьте електронну пошту для RemindMe',
        preheader: 'Підтвердьте електронну пошту, щоб завершити налаштування RemindMe. Посилання дійсне 24 години.',
        expiry: 'Посилання дійсне 24 години.',
        button: 'Підтвердити пошту',
        signOff: '— Команда RemindMe',
    },
};

const RESET_COPY: Record<
    Language,
    { subject: string; preheader: string; expiry: string; button: string; signOff: string }
> = {
    en: {
        subject: 'Reset your RemindMe password',
        preheader: 'Reset your RemindMe password. The link expires in 1 hour.',
        expiry: 'This link expires in 1 hour.',
        button: 'Reset your password',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Скиньте пароль для RemindMe',
        preheader: 'Скиньте пароль RemindMe. Посилання дійсне 1 годину.',
        expiry: 'Посилання дійсне 1 годину.',
        button: 'Скинути пароль',
        signOff: '— Команда RemindMe',
    },
};

const CHANGE_COPY: Record<
    Language,
    { subject: string; preheader: string; expiry: string; button: string; signOff: string }
> = {
    en: {
        subject: 'Confirm your new RemindMe email address',
        preheader: 'Confirm your new email address for RemindMe. The link expires in 24 hours.',
        expiry: 'This link expires in 24 hours.',
        button: 'Confirm new email',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Підтвердьте нову електронну адресу RemindMe',
        preheader: 'Підтвердьте нову електронну адресу для RemindMe. Посилання дійсне 24 години.',
        expiry: 'Посилання дійсне 24 години.',
        button: 'Підтвердити нову адресу',
        signOff: '— Команда RemindMe',
    },
};

const NOTICE_COPY: Record<
    Language,
    {
        subject: string;
        preheader: string;
        changed: (address: string) => string;
        signedOut: string;
        button: string;
        signOff: string;
    }
> = {
    en: {
        subject: 'Your RemindMe email address was changed',
        preheader: 'The email address for your RemindMe account was changed.',
        changed: (address) => `The email address for your RemindMe account was changed to ${address}.`,
        signedOut: 'Other signed-in devices have been signed out. Sign in again with the new address.',
        button: 'Sign in to RemindMe',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Адресу електронної пошти RemindMe змінено',
        preheader: 'Адресу електронної пошти вашого облікового запису RemindMe змінено.',
        changed: (address) => `Адресу електронної пошти вашого облікового запису RemindMe змінено на ${address}.`,
        signedOut: 'Інші пристрої вийшли з облікового запису. Увійдіть знову з новою адресою.',
        button: 'Увійти в RemindMe',
        signOff: '— Команда RemindMe',
    },
};

const PASSWORD_NOTICE_COPY: Record<
    Language,
    {
        subject: string;
        preheader: string;
        eyebrow: string;
        heading: string;
        signedOut: string;
        forgotPassword: string;
        button: string;
        signOff: string;
    }
> = {
    en: {
        subject: 'Your RemindMe password was changed',
        preheader: 'The password for your RemindMe account was changed.',
        eyebrow: 'Security notice',
        heading: 'Your password was changed',
        signedOut: 'Other signed-in devices have been signed out. Sign in again with your new password.',
        forgotPassword: "If you didn't make this change, use Forgot password on the sign-in page",
        button: 'Sign in to RemindMe',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Пароль RemindMe змінено',
        preheader: 'Пароль вашого облікового запису RemindMe змінено.',
        eyebrow: 'Повідомлення безпеки',
        heading: 'Ваш пароль змінено',
        signedOut: 'Інші пристрої вийшли з облікового запису. Увійдіть знову з новим паролем.',
        forgotPassword: 'Якщо ви не робили цю зміну, скиньте пароль: на сторінці входу натисніть «Забули пароль?»',
        button: 'Увійти в RemindMe',
        signOff: '— Команда RemindMe',
    },
};

describe.each(LANGUAGES)('verifyEmailTemplate in $name', ({ language }) => {
    const copy = VERIFY_COPY[language];
    const email = verifyEmailTemplate({ link: VERIFY_LINK, logoUrl: LOGO_URL, language });

    it('uses the verification subject', () => {
        expect(email.subject).toBe(copy.subject);
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(VERIFY_LINK);
        expect(email.html).toContain(VERIFY_LINK);
    });

    it('states the 24 hour expiry', () => {
        expect(email.text).toContain(copy.expiry);
        expect(email.html).toContain(copy.expiry);
    });

    it('signs off in the text and the html', () => {
        expect(email.text).toContain(copy.signOff);
        expect(email.html).toContain(copy.signOff);
    });

    it('renders the call-to-action as the accent pill button', () => {
        expect(email.html).toContain('<td bgcolor="#A65D45"');
        expect(email.html).toContain(`>${copy.button}</a>`);
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(copy.preheader);
        expect(email.html.indexOf(copy.preheader)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('sets the html lang attribute to the language of the email', () => {
        expect(email.html).toContain(`<html lang="${language}">`);
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(email.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = verifyEmailTemplate({
            link: 'http://localhost:5173/auth/verify-email?token="<>&',
            logoUrl: LOGO_URL,
            language,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });

    it('escapes a logo URL containing HTML special characters in the html', () => {
        const hostile = verifyEmailTemplate({
            link: VERIFY_LINK,
            logoUrl: 'http://localhost:5173/logo192.png?x="<>&',
            language,
        });

        expect(hostile.html).toContain('src="http://localhost:5173/logo192.png?x=&quot;&lt;&gt;&amp;"');
        expect(hostile.html).not.toContain('x="<>&');
    });
});

describe.each(LANGUAGES)('resetPasswordTemplate in $name', ({ language }) => {
    const copy = RESET_COPY[language];
    const email = resetPasswordTemplate({ link: RESET_LINK, logoUrl: LOGO_URL, language });

    it('uses the reset subject', () => {
        expect(email.subject).toBe(copy.subject);
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(RESET_LINK);
        expect(email.html).toContain(RESET_LINK);
    });

    it('states the 1 hour expiry and not the 24 hour one', () => {
        expect(email.text).toContain(copy.expiry);
        expect(email.html).toContain(copy.expiry);
        expect(email.text).not.toContain('24');
    });

    it('signs off in the text and the html', () => {
        expect(email.text).toContain(copy.signOff);
        expect(email.html).toContain(copy.signOff);
    });

    it('renders the call-to-action as the accent pill button', () => {
        expect(email.html).toContain('<td bgcolor="#A65D45"');
        expect(email.html).toContain(`>${copy.button}</a>`);
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(copy.preheader);
        expect(email.html.indexOf(copy.preheader)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('sets the html lang attribute to the language of the email', () => {
        expect(email.html).toContain(`<html lang="${language}">`);
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(email.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = resetPasswordTemplate({
            link: 'http://localhost:5173/auth/reset-password?token="<>&',
            logoUrl: LOGO_URL,
            language,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });

    it('escapes a logo URL containing HTML special characters in the html', () => {
        const hostile = resetPasswordTemplate({
            link: RESET_LINK,
            logoUrl: 'http://localhost:5173/logo192.png?x="<>&',
            language,
        });

        expect(hostile.html).toContain('src="http://localhost:5173/logo192.png?x=&quot;&lt;&gt;&amp;"');
        expect(hostile.html).not.toContain('x="<>&');
    });
});

describe.each(LANGUAGES)('confirmEmailChangeTemplate in $name', ({ language }) => {
    const copy = CHANGE_COPY[language];
    const email = confirmEmailChangeTemplate({ link: CHANGE_LINK, logoUrl: LOGO_URL, language });

    it('uses the email change subject', () => {
        expect(email.subject).toBe(copy.subject);
    });

    it('carries the link in the text and the html', () => {
        expect(email.text).toContain(CHANGE_LINK);
        expect(email.html).toContain(CHANGE_LINK);
    });

    it('states the 24 hour expiry', () => {
        expect(email.text).toContain(copy.expiry);
        expect(email.html).toContain(copy.expiry);
    });

    it('signs off in the text and the html', () => {
        expect(email.text).toContain(copy.signOff);
        expect(email.html).toContain(copy.signOff);
    });

    it('renders the call-to-action as the accent pill button', () => {
        expect(email.html).toContain('<td bgcolor="#A65D45"');
        expect(email.html).toContain(`>${copy.button}</a>`);
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = email.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(copy.preheader);
        expect(email.html.indexOf(copy.preheader)).toBeLessThan(email.html.indexOf('<table'));
    });

    it('sets the html lang attribute to the language of the email', () => {
        expect(email.html).toContain(`<html lang="${language}">`);
    });

    it('escapes a link containing HTML special characters in the html', () => {
        const hostile = confirmEmailChangeTemplate({
            link: 'http://localhost:5173/auth/confirm-email-change?token="<>&',
            logoUrl: LOGO_URL,
            language,
        });

        expect(hostile.html).toContain('token=&quot;&lt;&gt;&amp;');
        expect(hostile.html).not.toContain('"<>&');
    });
});

describe.each(LANGUAGES)('emailChangedNoticeTemplate in $name', ({ language }) => {
    const copy = NOTICE_COPY[language];
    const notice = emailChangedNoticeTemplate({
        newEmail: 'new@example.com',
        loginUrl: LOGIN_URL,
        logoUrl: LOGO_URL,
        language,
    });

    it('uses the notice subject', () => {
        expect(notice.subject).toBe(copy.subject);
    });

    it('names the new address in the text and the html', () => {
        expect(notice.text).toContain(copy.changed('new@example.com'));
        expect(notice.html).toContain(copy.changed('new@example.com'));
    });

    it('says other signed-in devices were signed out, in the text and the html', () => {
        expect(notice.text).toContain(copy.signedOut);
        expect(notice.html).toContain(copy.signedOut);
    });

    it('links the call-to-action to the sign-in page', () => {
        expect(notice.html).toContain(`href="${LOGIN_URL}"`);
        expect(notice.html).toContain(`>${copy.button}</a>`);
    });

    it('signs off in the text and the html', () => {
        expect(notice.text).toContain(copy.signOff);
        expect(notice.html).toContain(copy.signOff);
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = notice.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(copy.preheader);
        expect(notice.html.indexOf(copy.preheader)).toBeLessThan(notice.html.indexOf('<table'));
    });

    it('sets the html lang attribute to the language of the email', () => {
        expect(notice.html).toContain(`<html lang="${language}">`);
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(notice.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes the new address in the html', () => {
        const hostile = emailChangedNoticeTemplate({
            newEmail: 'x"<>&@example.com',
            loginUrl: LOGIN_URL,
            logoUrl: LOGO_URL,
            language,
        });

        expect(hostile.html).toContain(copy.changed('x&quot;&lt;&gt;&amp;@example.com'));
        expect(hostile.html).not.toContain('x"<>&@example.com');
    });
});

describe.each(LANGUAGES)('passwordChangedNoticeTemplate in $name', ({ language }) => {
    const copy = PASSWORD_NOTICE_COPY[language];
    const notice = passwordChangedNoticeTemplate({ loginUrl: LOGIN_URL, logoUrl: LOGO_URL, language });

    it('uses the password notice subject', () => {
        expect(notice.subject).toBe(copy.subject);
    });

    it('says other signed-in devices were signed out, in the text and the html', () => {
        expect(notice.text).toContain(copy.signedOut);
        expect(notice.html).toContain(copy.signedOut);
    });

    it('points someone who did not make the change to Forgot password, in the text and the html', () => {
        expect(notice.text).toContain(copy.forgotPassword);
        expect(notice.html).toContain(copy.forgotPassword);
    });

    it('links the call-to-action to the sign-in page', () => {
        expect(notice.html).toContain(`href="${LOGIN_URL}"`);
        expect(notice.html).toContain(`>${copy.button}</a>`);
    });

    it('signs off in the text and the html', () => {
        expect(notice.text).toContain(copy.signOff);
        expect(notice.html).toContain(copy.signOff);
    });

    it('shows the security notice eyebrow and the heading in the html', () => {
        expect(notice.html).toContain(`>${copy.eyebrow}</p>`);
        expect(notice.html).toContain(`>${copy.heading}</h1>`);
    });

    it('puts the preheader in a hidden div ahead of the card', () => {
        const hidden = notice.html.match(/<div style="display:none[^"]*">([^<]*)<\/div>/);

        expect(hidden?.[1]).toBe(copy.preheader);
        expect(notice.html.indexOf(copy.preheader)).toBeLessThan(notice.html.indexOf('<table'));
    });

    it('sets the html lang attribute to the language of the email', () => {
        expect(notice.html).toContain(`<html lang="${language}">`);
    });

    it('shows the logo as a 32px image with the alt text RemindMe', () => {
        expect(notice.html).toContain(`<img src="${LOGO_URL}" width="32" height="32" alt="RemindMe"`);
    });

    it('escapes the sign-in link in the html', () => {
        const hostile = passwordChangedNoticeTemplate({
            loginUrl: 'http://localhost:5173/?auth=login&x="<>',
            logoUrl: LOGO_URL,
            language,
        });

        expect(hostile.html).toContain('href="http://localhost:5173/?auth=login&amp;x=&quot;&lt;&gt;"');
        expect(hostile.html).not.toContain('x="<>');
    });
});
