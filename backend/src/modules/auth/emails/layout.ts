import type { Language } from '@remindme/contracts/auth';

/** The subject, plain-text body and HTML body of one email. */
export type EmailContent = {
    subject: string;
    text: string;
    html: string;
};

/** Escapes a value for use as HTML text or inside a double-quoted attribute. */
export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/** The call-to-action button. `label` and `href` are plain text; the layout escapes them. */
export type EmailButton = {
    label: string;
    href: string;
};

/**
 * What one email places in the shared layout. `paragraphs`, `note` and `signOff` are already-escaped HTML.
 * `preheader`, `eyebrow`, `heading`, `logoUrl` and the button fields are plain text, and the layout escapes them.
 */
export type EmailLayoutInput = {
    /** The language of the email: sets the html lang attribute and the layout's own lines. */
    language: Language;
    /** Hidden preview text that mail clients show beside the subject. */
    preheader: string;
    eyebrow: string;
    heading: string;
    paragraphs: string[];
    button: EmailButton;
    /** Absolute URL of the logo image in the header. Mail clients load it, so it must point at a public origin. */
    logoUrl: string;
    /** A short muted line placed after the paragraphs, e.g. "If you didn't request this...". */
    note?: string;
    /** The closing line, e.g. "— The RemindMe team". Rendered as the last line of the content block. */
    signOff?: string;
};

// Tokens from the "Email template · daily reminder" design. Inline styles only: mail clients strip <style> blocks.
const PAGE_BG = '#F3EEE6';
const CARD_BG = '#FFFDF8';
const CARD_BORDER = '#E9E1D4';
const RULE = '#EFE6DA';
const INK = '#2E2620';
const MUTED = '#6E6257';
const ACCENT = '#A65D45';
const SANS = 'Arial,Helvetica,sans-serif';

const BODY_STYLE = `margin:0 0 16px 0;font-family:${SANS};font-size:16px;line-height:26px;color:${INK};`;
const NOTE_STYLE = `margin:0 0 16px 0;font-family:${SANS};font-size:14px;line-height:22px;color:${MUTED};`;

/** The lines the layout itself adds around every email, in each interface language. */
const LAYOUT_COPY: Record<Language, { helpLine: string; support: string; footer: string }> = {
    en: {
        helpLine: 'Button not working? Paste this link into your browser:',
        support: 'Questions? Just reply to this email.',
        footer: 'You received this email because of an action on your RemindMe account.',
    },
    uk: {
        helpLine: 'Кнопка не працює? Скопіюйте це посилання у браузер:',
        support: 'Є питання? Просто відповідайте на цей лист.',
        footer: 'Ви отримали цей лист через дію з вашим обліковим записом RemindMe.',
    },
};

/**
 * Wraps one email in the RemindMe design: a hidden preheader, a 600px card with the logo and wordmark, eyebrow, heading,
 * body, pill button, a fallback link, a help line, and a footer under the card.
 * Pure: no I/O, so the templates can be tested without the mailer.
 */
export function renderEmailLayout({
    language,
    preheader,
    eyebrow,
    heading,
    paragraphs,
    button,
    logoUrl,
    note,
    signOff,
}: EmailLayoutInput): string {
    const href = escapeHtml(button.href);
    const logo = escapeHtml(logoUrl);
    const bodyHtml = paragraphs.map((paragraph) => `<p style="${BODY_STYLE}">${paragraph}</p>`).join('\n');
    const noteHtml = note ? `<p style="${NOTE_STYLE}">${note}</p>` : '';
    const signOffHtml = signOff ? `<p style="${BODY_STYLE}">${signOff}</p>` : '';
    const year = new Date().getFullYear();
    const copy = LAYOUT_COPY[language];

    return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${PAGE_BG};">
<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:${PAGE_BG};">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${PAGE_BG};">
<tr>
<td align="center" style="padding:40px 16px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;border-collapse:separate;background-color:${CARD_BG};border:1px solid ${CARD_BORDER};border-radius:16px;">
<tr>
<td style="padding:28px 40px 20px 40px;border-bottom:1px solid ${RULE};">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
<tr>
<td style="padding-right:10px;vertical-align:middle;"><img src="${logo}" width="32" height="32" alt="RemindMe" style="display:block; width:32px; height:32px; border:0; outline:none; text-decoration:none; border-radius:8px"></td>
<td style="vertical-align:middle;font-family:${SANS};font-size:22px;line-height:28px;font-weight:bold;color:${INK};">RemindMe</td>
</tr>
</table>
</td>
</tr>
<tr>
<td style="padding:36px 40px 8px 40px;font-family:${SANS};color:${INK};">
<p style="margin:0 0 12px 0;font-family:${SANS};font-size:12px;line-height:16px;font-weight:bold;letter-spacing:1.5px;text-transform:uppercase;color:${ACCENT};">${escapeHtml(eyebrow)}</p>
<h1 style="margin:0 0 16px 0;font-family:${SANS};font-size:30px;line-height:38px;font-weight:normal;color:${INK};">${escapeHtml(heading)}</h1>
${bodyHtml}
${noteHtml}
${signOffHtml}
</td>
</tr>
<tr>
<td style="padding:0 40px 32px 40px;font-family:${SANS};">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
<tr>
<td bgcolor="${ACCENT}" style="border-radius:999px;background-color:${ACCENT};">
<a href="${href}" style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:16px;line-height:20px;font-weight:bold;color:#FFFFFF;text-decoration:none;border-radius:999px;">${escapeHtml(button.label)}</a>
</td>
</tr>
</table>
<p style="margin:20px 0 0 0;font-family:${SANS};font-size:13px;line-height:20px;color:${MUTED};">${copy.helpLine}<br>
<a href="${href}" style="color:${ACCENT};text-decoration:underline;word-break:break-all;">${href}</a></p>
</td>
</tr>
<tr>
<td style="padding:20px 40px;border-top:1px solid ${RULE};font-family:${SANS};font-size:14px;line-height:22px;color:${MUTED};">${copy.support}</td>
</tr>
</table>
<p style="margin:0;padding:24px 24px 0 24px;font-family:${SANS};font-size:12px;line-height:19px;color:${MUTED};text-align:center;">${copy.footer} · © ${year} RemindMe</p>
</td>
</tr>
</table>
</body>
</html>`;
}
