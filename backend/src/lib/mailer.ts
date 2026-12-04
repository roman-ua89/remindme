import pino from 'pino';

import { env } from '../config/env.js';

const logger = pino({ name: 'mailer' });

const RESEND_EMAILS_URL = 'https://api.resend.com/emails';

export type MailMessage = {
    to: string;
    subject: string;
    text: string;
    html: string;
};

/** Builds a link into the web app with the token as the `token` query parameter. Pure: the base URL is passed in. */
export function buildAppLink(baseUrl: string, path: string, token: string): string {
    const url = new URL(`${baseUrl.replace(/\/+$/, '')}${path}`);
    url.searchParams.set('token', token);
    return url.toString();
}

/** Builds an absolute URL to a file the web app serves, such as `/logo192.png`. No token. Pure: the base URL is passed in. */
export function buildAppAssetUrl(baseUrl: string, path: string): string {
    return new URL(`${baseUrl.replace(/\/+$/, '')}${path}`).toString();
}

async function sendWithResend(apiKey: string, message: MailMessage): Promise<void> {
    const response = await fetch(RESEND_EMAILS_URL, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            from: env.MAIL_FROM,
            to: [message.to],
            subject: message.subject,
            text: message.text,
            html: message.html,
        }),
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Resend rejected the email with status ${response.status}: ${details}`);
    }
}

/** Splits `Name <email>` into its parts; a bare address has no name. */
export function parseMailbox(value: string): { Email: string; Name?: string } {
    const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(value);
    if (!match) return { Email: value.trim() };
    const name = match[1].replace(/^"|"$/g, '');
    return name ? { Email: match[2], Name: name } : { Email: match[2] };
}

async function sendWithMailpit(baseUrl: string, message: MailMessage): Promise<void> {
    const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/api/v1/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            From: parseMailbox(env.MAIL_FROM),
            To: [{ Email: message.to }],
            Subject: message.subject,
            Text: message.text,
            HTML: message.html,
        }),
        signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Mailpit rejected the email with status ${response.status}: ${details}`);
    }
}

/**
 * Sends one email with the configured driver. `console` (default) only logs the message, so links
 * such as password resets can be used in development. `mailpit` delivers to the local Mailpit inbox
 * (`docker compose up -d`, then http://localhost:8025). `resend` calls the Resend HTTP API and throws on failure.
 */
export async function sendMail(message: MailMessage): Promise<void> {
    if (env.MAIL_DRIVER === 'resend') {
        if (!env.RESEND_API_KEY) {
            throw new Error('RESEND_API_KEY is required when MAIL_DRIVER is resend');
        }
        await sendWithResend(env.RESEND_API_KEY, message);
        return;
    }

    if (env.MAIL_DRIVER === 'mailpit') {
        await sendWithMailpit(env.MAILPIT_URL, message);
        logger.info({ to: message.to, subject: message.subject }, `mail delivered to Mailpit (${env.MAILPIT_URL})`);
        return;
    }

    logger.info(
        { to: message.to, subject: message.subject, text: message.text },
        'mail not sent (MAIL_DRIVER=console)',
    );
}
