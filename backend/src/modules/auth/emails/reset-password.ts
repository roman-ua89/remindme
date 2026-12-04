import { type EmailContent, renderEmailLayout } from './layout.js';

const SUBJECT = 'Reset your RemindMe password';

/**
 * The email that carries a password reset link. `link` is the full reset URL, token included.
 * The link expires in 1 hour (the expiry set in forgotPassword in auth.service.ts).
 * `logoUrl` is the absolute URL of the logo shown in the HTML header.
 */
export function resetPasswordTemplate({ link, logoUrl }: { link: string; logoUrl: string }): EmailContent {
    const text = `Hi,

We received a request to reset the password for your RemindMe account.

Choose a new password by opening this link:
${link}

This link expires in 1 hour.

If you didn't request this, you can ignore this email.

— The RemindMe team`;

    const html = renderEmailLayout({
        preheader: 'Reset your RemindMe password. The link expires in 1 hour.',
        eyebrow: 'Password reset',
        heading: 'Reset your password',
        paragraphs: [
            'Hi,',
            'We received a request to reset the password for your RemindMe account.',
            'This link expires in 1 hour.',
        ],
        note: "If you didn't request this, you can ignore this email.",
        signOff: '— The RemindMe team',
        button: { label: 'Reset your password', href: link },
        logoUrl,
    });

    return { subject: SUBJECT, text, html };
}
