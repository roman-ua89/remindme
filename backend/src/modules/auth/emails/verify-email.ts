import { type EmailContent, renderEmailLayout } from './layout.js';

const SUBJECT = 'Verify your email for RemindMe';

/**
 * The email that asks a new or resent account to confirm its address. `link` is the full verification URL,
 * token included. The link expires in 24 hours (EMAIL_VERIFICATION_TTL_MS in auth.service.ts).
 * `logoUrl` is the absolute URL of the logo shown in the HTML header.
 */
export function verifyEmailTemplate({ link, logoUrl }: { link: string; logoUrl: string }): EmailContent {
    const text = `Hi,

Confirm your email address to finish setting up your RemindMe account.

Verify your email by opening this link:
${link}

This link expires in 24 hours.

If you didn't request this, you can ignore this email.

— The RemindMe team`;

    const html = renderEmailLayout({
        preheader: 'Verify your email to finish setting up RemindMe. The link expires in 24 hours.',
        eyebrow: 'Verify your email',
        heading: 'Confirm your email address',
        paragraphs: [
            'Hi,',
            'Confirm your email address to finish setting up your RemindMe account.',
            'This link expires in 24 hours.',
        ],
        note: "If you didn't request this, you can ignore this email.",
        signOff: '— The RemindMe team',
        button: { label: 'Verify your email', href: link },
        logoUrl,
    });

    return { subject: SUBJECT, text, html };
}
