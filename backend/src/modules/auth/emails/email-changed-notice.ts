import type { Language } from '@remindme/contracts/auth';

import { type EmailContent, escapeHtml, renderEmailLayout } from './layout.js';

type Copy = {
    subject: string;
    preheader: string;
    eyebrow: string;
    heading: string;
    greeting: string;
    changed: (newEmail: string) => string;
    signedOut: string;
    note: string;
    button: string;
    signOff: string;
};

const COPY: Record<Language, Copy> = {
    en: {
        subject: 'Your RemindMe email address was changed',
        preheader: 'The email address for your RemindMe account was changed.',
        eyebrow: 'Security notice',
        heading: 'Your email address was changed',
        greeting: 'Hi,',
        changed: (newEmail) => `The email address for your RemindMe account was changed to ${newEmail}.`,
        signedOut: 'Other signed-in devices have been signed out. Sign in again with the new address.',
        note: "If you didn't make this change, use Forgot password on the sign-in page to reset your password.",
        button: 'Sign in to RemindMe',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Адресу електронної пошти RemindMe змінено',
        preheader: 'Адресу електронної пошти вашого облікового запису RemindMe змінено.',
        eyebrow: 'Повідомлення безпеки',
        heading: 'Вашу адресу електронної пошти змінено',
        greeting: 'Доброго дня,',
        changed: (newEmail) => `Адресу електронної пошти вашого облікового запису RemindMe змінено на ${newEmail}.`,
        signedOut: 'Інші пристрої вийшли з облікового запису. Увійдіть знову з новою адресою.',
        note: 'Якщо ви не робили цю зміну, скиньте пароль: на сторінці входу натисніть «Забули пароль?».',
        button: 'Увійти в RemindMe',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The security notice sent to the old address once an email change is confirmed, in the account's language. It names the
 * new address and says that other signed-in devices were signed out. `newEmail` is plain text: it is escaped here for the
 * HTML. `loginUrl` is the absolute URL of the sign-in page and `logoUrl` the absolute URL of the logo shown in the HTML header.
 */
export function emailChangedNoticeTemplate({
    newEmail,
    loginUrl,
    logoUrl,
    language,
}: {
    newEmail: string;
    loginUrl: string;
    logoUrl: string;
    language: Language;
}): EmailContent {
    const copy = COPY[language];

    const text = [copy.greeting, copy.changed(newEmail), copy.signedOut, copy.note, copy.signOff].join('\n\n');

    const html = renderEmailLayout({
        language,
        preheader: copy.preheader,
        eyebrow: copy.eyebrow,
        heading: copy.heading,
        paragraphs: [copy.greeting, copy.changed(escapeHtml(newEmail)), copy.signedOut],
        note: copy.note,
        signOff: copy.signOff,
        button: { label: copy.button, href: loginUrl },
        logoUrl,
    });

    return { subject: copy.subject, text, html };
}
