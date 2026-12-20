import type { Language } from '@remindme/contracts/auth';

import { type EmailContent, renderEmailLayout } from './layout.js';

type Copy = {
    subject: string;
    preheader: string;
    eyebrow: string;
    heading: string;
    greeting: string;
    intro: string;
    signedOut: string;
    note: string;
    button: string;
    signOff: string;
};

const COPY: Record<Language, Copy> = {
    en: {
        subject: 'Your RemindMe password was changed',
        preheader: 'The password for your RemindMe account was changed.',
        eyebrow: 'Security notice',
        heading: 'Your password was changed',
        greeting: 'Hi,',
        intro: 'The password for your RemindMe account was changed.',
        signedOut: 'Other signed-in devices have been signed out. Sign in again with your new password.',
        note: "If you didn't make this change, use Forgot password on the sign-in page to reset your password.",
        button: 'Sign in to RemindMe',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Пароль RemindMe змінено',
        preheader: 'Пароль вашого облікового запису RemindMe змінено.',
        eyebrow: 'Повідомлення безпеки',
        heading: 'Ваш пароль змінено',
        greeting: 'Доброго дня,',
        intro: 'Пароль вашого облікового запису RemindMe змінено.',
        signedOut: 'Інші пристрої вийшли з облікового запису. Увійдіть знову з новим паролем.',
        note: 'Якщо ви не робили цю зміну, скиньте пароль: на сторінці входу натисніть «Забули пароль?».',
        button: 'Увійти в RemindMe',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The security notice sent to the account address once the password is changed, in the account's language. It says that
 * other signed-in devices were signed out, and points to Forgot password for anyone who didn't make the change. `loginUrl`
 * is the absolute URL of the sign-in page and `logoUrl` the absolute URL of the logo shown in the HTML header.
 */
export function passwordChangedNoticeTemplate({
    loginUrl,
    logoUrl,
    language,
}: {
    loginUrl: string;
    logoUrl: string;
    language: Language;
}): EmailContent {
    const copy = COPY[language];

    const text = [copy.greeting, copy.intro, copy.signedOut, copy.note, copy.signOff].join('\n\n');

    const html = renderEmailLayout({
        language,
        preheader: copy.preheader,
        eyebrow: copy.eyebrow,
        heading: copy.heading,
        paragraphs: [copy.greeting, copy.intro, copy.signedOut],
        note: copy.note,
        signOff: copy.signOff,
        button: { label: copy.button, href: loginUrl },
        logoUrl,
    });

    return { subject: copy.subject, text, html };
}
