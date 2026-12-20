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
        subject: 'Confirm your new RemindMe email address',
        preheader: 'Confirm your new email address for RemindMe. The link expires in 24 hours.',
        eyebrow: 'Change email',
        heading: 'Confirm your new email address',
        greeting: 'Hi,',
        intro: 'Confirm this address to make it the email of your RemindMe account.',
        instruction: 'Confirm your new email by opening this link:',
        expiry: 'This link expires in 24 hours.',
        note: "If you didn't request this, you can ignore this email. Your account keeps its current email.",
        button: 'Confirm new email',
        signOff: '— The RemindMe team',
    },
    uk: {
        subject: 'Підтвердьте нову електронну адресу RemindMe',
        preheader: 'Підтвердьте нову електронну адресу для RemindMe. Посилання дійсне 24 години.',
        eyebrow: 'Зміна електронної пошти',
        heading: 'Підтвердіть нову електронну адресу',
        greeting: 'Доброго дня,',
        intro: 'Підтвердіть цю адресу, щоб зробити її електронною поштою вашого облікового запису RemindMe.',
        instruction: 'Щоб підтвердити нову адресу, відкрийте це посилання:',
        expiry: 'Посилання дійсне 24 години.',
        note: 'Якщо ви не робили цей запит, просто проігноруйте цей лист. Ваш обліковий запис і далі матиме поточну адресу.',
        button: 'Підтвердити нову адресу',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The email that asks the new address to confirm an email change, in the account's language. `link` is the full
 * confirmation URL, token included. The link expires in 24 hours (EMAIL_CHANGE_TTL_MS in account.service.ts). `logoUrl`
 * is the absolute URL of the logo shown in the HTML header.
 */
export function confirmEmailChangeTemplate({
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
