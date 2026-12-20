import type { Language } from '@remindme/contracts/auth';

import { type EmailContent, renderEmailLayout } from './layout.js';

type Copy = {
    subject: string;
    preheader: string;
    eyebrow: string;
    heading: string;
    greeting: string;
    intro: string;
    instruction: string;
    expiry: string;
    note: string;
    button: string;
    signOff: string;
};

const COPY: Record<Language, Copy> = {
    en: {
        subject: 'Verify your email for RemindMe',
        preheader: 'Verify your email to finish setting up RemindMe. The link expires in 24 hours.',
        eyebrow: 'Verify your email',
        heading: 'Confirm your email address',
        greeting: 'Hi,',
        intro: 'Confirm your email address to finish setting up your RemindMe account.',
        instruction: 'Verify your email by opening this link:',
        expiry: 'This link expires in 24 hours.',
        note: "If you didn't request this, you can ignore this email.",
        button: 'Verify your email',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Підтвердьте електронну пошту для RemindMe',
        preheader: 'Підтвердьте електронну пошту, щоб завершити налаштування RemindMe. Посилання дійсне 24 години.',
        eyebrow: 'Підтвердження пошти',
        heading: 'Підтвердіть адресу електронної пошти',
        greeting: 'Доброго дня,',
        intro: 'Підтвердіть адресу електронної пошти, щоб завершити створення облікового запису RemindMe.',
        instruction: 'Щоб підтвердити пошту, відкрийте це посилання:',
        expiry: 'Посилання дійсне 24 години.',
        note: 'Якщо ви не робили цей запит, просто проігноруйте цей лист.',
        button: 'Підтвердити пошту',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The email that asks a new or resent account to confirm its address, in the account's language. `link` is the full
 * verification URL, token included. The link expires in 24 hours (EMAIL_VERIFICATION_TTL_MS in auth.service.ts).
 * `logoUrl` is the absolute URL of the logo shown in the HTML header.
 */
export function verifyEmailTemplate({
    link,
    logoUrl,
    language,
}: {
    link: string;
    logoUrl: string;
    language: Language;
}): EmailContent {
    const copy = COPY[language];

    const text = [copy.greeting, copy.intro, `${copy.instruction}\n${link}`, copy.expiry, copy.note, copy.signOff].join(
        '\n\n',
    );

    const html = renderEmailLayout({
        language,
        preheader: copy.preheader,
        eyebrow: copy.eyebrow,
        heading: copy.heading,
        paragraphs: [copy.greeting, copy.intro, copy.expiry],
        note: copy.note,
        signOff: copy.signOff,
        button: { label: copy.button, href: link },
        logoUrl,
    });

    return { subject: copy.subject, text, html };
}
