import { FEEDBACK_TITLE_MAX_LENGTH } from '@remindme/contracts/feedback';
import type { AdminFeedback } from '@remindme/contracts/feedback';

/** The reply title starts as `Re: <subject>`, cut to the title limit so the prefilled form is valid. */
export function getReplyTitle(subject: string): string {
    return `Re: ${subject}`.slice(0, FEEDBACK_TITLE_MAX_LENGTH);
}

/** One value the app attached: `label` is the word shown before it, or null for the browser, which is shown as it is. */
export type AttachedPart = { label: 'page' | 'version' | 'screen' | null; value: string };

/**
 * What the app attached to a Bug message, in the order the admin sees it: page · version · browser · screen.
 * Idea and Other messages attach nothing, so the list is empty and the line is not shown.
 */
export function getAttachedParts(feedback: Pick<AdminFeedback, 'page' | 'appVersion' | 'userAgent' | 'screenSize'>): AttachedPart[] {
    const parts: AttachedPart[] = [];
    if (feedback.page) parts.push({ label: 'page', value: feedback.page });
    if (feedback.appVersion) parts.push({ label: 'version', value: feedback.appVersion });
    if (feedback.userAgent) parts.push({ label: null, value: feedback.userAgent });
    if (feedback.screenSize) parts.push({ label: 'screen', value: feedback.screenSize });
    return parts;
}
