import { type EmailContent, escapeHtml, renderEmailLayout } from './layout.js';

const SUBJECT = 'Your RemindMe email address was changed';

/**
 * The security notice sent to the old address once an email change is confirmed. It names the new address and says that
 * other signed-in devices were signed out. `newEmail` is plain text: it is escaped here for the HTML. `loginUrl` is the
 * absolute URL of the sign-in page and `logoUrl` the absolute URL of the logo shown in the HTML header.
 */
export function emailChangedNoticeTemplate({
    newEmail,
    loginUrl,
    logoUrl,
}: {
    newEmail: string;
    loginUrl: string;
    logoUrl: string;
}): EmailContent {
    const text = `Hi,

The email address for your RemindMe account was changed to ${newEmail}.

Other signed-in devices have been signed out. Sign in again with the new address.

If you didn't make this change, use Forgot password on the sign-in page to reset your password.

— The RemindMe team`;

    const html = renderEmailLayout({
        preheader: 'The email address for your RemindMe account was changed.',
        eyebrow: 'Security notice',
        heading: 'Your email address was changed',
        paragraphs: [
            'Hi,',
            `The email address for your RemindMe account was changed to ${escapeHtml(newEmail)}.`,
            'Other signed-in devices have been signed out. Sign in again with the new address.',
        ],
        note: "If you didn't make this change, use Forgot password on the sign-in page to reset your password.",
        signOff: '— The RemindMe team',
        button: { label: 'Sign in to RemindMe', href: loginUrl },
        logoUrl,
    });

    return { subject: SUBJECT, text, html };
}
