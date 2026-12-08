import { type EmailContent, renderEmailLayout } from './layout.js';

const SUBJECT = 'Confirm your new RemindMe email address';

/**
 * The email that asks the new address to confirm an email change. `link` is the full confirmation URL, token included.
 * The link expires in 24 hours (EMAIL_CHANGE_TTL_MS in account.service.ts). `logoUrl` is the absolute URL of the logo
 * shown in the HTML header.
 */
export function confirmEmailChangeTemplate({ link, logoUrl }: { link: string; logoUrl: string }): EmailContent {
    const text = `Hi,

Confirm this address to make it the email of your RemindMe account.

Confirm your new email by opening this link:
${link}

This link expires in 24 hours.

If you didn't request this, you can ignore this email. Your account keeps its current email.

— The RemindMe team`;

    const html = renderEmailLayout({
        preheader: 'Confirm your new email address for RemindMe. The link expires in 24 hours.',
        eyebrow: 'Change email',
        heading: 'Confirm your new email address',
        paragraphs: [
            'Hi,',
            'Confirm this address to make it the email of your RemindMe account.',
            'This link expires in 24 hours.',
        ],
        note: "If you didn't request this, you can ignore this email. Your account keeps its current email.",
        signOff: '— The RemindMe team',
        button: { label: 'Confirm new email', href: link },
        logoUrl,
    });

    return { subject: SUBJECT, text, html };
}
