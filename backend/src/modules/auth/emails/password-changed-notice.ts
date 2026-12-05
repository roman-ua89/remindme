import { type EmailContent, renderEmailLayout } from './layout.js';

const SUBJECT = 'Your RemindMe password was changed';

/**
 * The security notice sent to the account address once the password is changed. It says that other signed-in devices
 * were signed out, and points to Forgot password for anyone who didn't make the change. `loginUrl` is the absolute URL of
 * the sign-in page and `logoUrl` the absolute URL of the logo shown in the HTML header.
 */
export function passwordChangedNoticeTemplate({
    loginUrl,
    logoUrl,
}: {
    loginUrl: string;
    logoUrl: string;
}): EmailContent {
    const text = `Hi,

The password for your RemindMe account was changed.

Other signed-in devices have been signed out. Sign in again with your new password.

If you didn't make this change, use Forgot password on the sign-in page to reset your password.

— The RemindMe team`;

    const html = renderEmailLayout({
        preheader: 'The password for your RemindMe account was changed.',
        eyebrow: 'Security notice',
        heading: 'Your password was changed',
        paragraphs: [
            'Hi,',
            'The password for your RemindMe account was changed.',
            'Other signed-in devices have been signed out. Sign in again with your new password.',
        ],
        note: "If you didn't make this change, use Forgot password on the sign-in page to reset your password.",
        signOff: '— The RemindMe team',
        button: { label: 'Sign in to RemindMe', href: loginUrl },
        logoUrl,
    });

    return { subject: SUBJECT, text, html };
}
