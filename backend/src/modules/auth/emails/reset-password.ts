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
        subject: 'Reset your RemindMe password',
        preheader: 'Reset your RemindMe password. The link expires in 1 hour.',
        eyebrow: 'Password reset',
        heading: 'Reset your password',
        greeting: 'Hi,',
        intro: 'We received a request to reset the password for your RemindMe account.',
        instruction: 'Choose a new password by opening this link:',
        expiry: 'This link expires in 1 hour.',
        note: "If you didn't request this, you can ignore this email.",
        button: 'Reset your password',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Скиньте пароль для RemindMe',
        preheader: 'Скиньте пароль RemindMe. Посилання дійсне 1 годину.',
        eyebrow: 'Відновлення пароля',
        heading: 'Скиньте пароль',
        greeting: 'Доброго дня,',
        intro: 'Ми отримали запит на скидання пароля для вашого облікового запису RemindMe.',
        instruction: 'Щоб обрати новий пароль, відкрийте це посилання:',
        expiry: 'Посилання дійсне 1 годину.',
        note: 'Якщо ви не робили цей запит, просто проігноруйте цей лист.',
        button: 'Скинути пароль',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The email that carries a password reset link, in the account's language. `link` is the full reset URL, token included.
 * The link expires in 1 hour (the expiry set in forgotPassword in auth.service.ts).
 * `logoUrl` is the absolute URL of the logo shown in the HTML header.
 */
export function resetPasswordTemplate({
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
