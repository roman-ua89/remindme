import type { Language } from '@remindme/contracts/auth';

import { type EmailContent, escapeHtml, renderEmailLayout } from '../../auth/emails/layout.js';

type Copy = {
    preheader: string;
    eyebrow: string;
    greeting: string;
    intro: string;
    button: string;
    signOff: string;
};

/** Only the frame is translated: the admin's title and message go out as written. */
const COPY: Record<Language, Copy> = {
    en: {
        preheader: 'RemindMe replied to your feedback.',
        eyebrow: 'Feedback reply',
        greeting: 'Hi,',
        intro: 'Thank you for your feedback on RemindMe. Here is our reply:',
        button: 'Open RemindMe',
        signOff: '— The RemindMe team',
    },
    uk: {
        preheader: 'RemindMe відповів на ваш відгук.',
        eyebrow: 'Відповідь на відгук',
        greeting: 'Доброго дня,',
        intro: 'Дякуємо за ваш відгук про RemindMe. Ось наша відповідь:',
        button: 'Відкрити RemindMe',
        signOff: '— Команда RemindMe',
    },
};

/**
 * The reply an admin sends to a feedback sender, in the language the sender's page was in. The admin's title is the
 * subject and the heading; the message follows as written. Pure: the logo and app URLs are passed in.
 */
export function replyFeedbackTemplate({
    title,
    message,
    language,
    logoUrl,
    appUrl,
}: {
    title: string;
    message: string;
    language: Language;
    logoUrl: string;
    appUrl: string;
}): EmailContent {
    const copy = COPY[language];
    const messageHtml = escapeHtml(message).replace(/\r?\n/g, '<br>');

    const text = [copy.greeting, copy.intro, title, message, copy.signOff].join('\n\n');

    const html = renderEmailLayout({
        language,
        preheader: copy.preheader,
        eyebrow: copy.eyebrow,
        heading: title,
        paragraphs: [copy.greeting, copy.intro, messageHtml],
        signOff: copy.signOff,
        button: { label: copy.button, href: appUrl },
        logoUrl,
    });

    return { subject: title, text, html };
}
