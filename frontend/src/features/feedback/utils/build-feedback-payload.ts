import type { Language } from '@remindme/contracts/auth';
import type { CreateFeedbackInput } from '@remindme/contracts/feedback';

import type { FeedbackFormValues } from '@/features/feedback/schemas';

/** What the page knows besides the form: who is sending, the page they came from, and the browser. */
export type FeedbackSubmitContext = {
    isGuest: boolean;
    /** The page the user came from (`from`), already a safe path. */
    page?: string;
    language: Language;
    appVersion: string;
    userAgent: string;
    /** `WIDTHxHEIGHT`, e.g. `1440x900`. */
    screenSize: string;
};

/**
 * The body of `POST /feedback`. The email goes only for a guest. The page, app version, browser and screen size go only with
 * a Bug at the moment of sending: an Idea or Other carries none of them.
 */
export const buildFeedbackPayload = (values: FeedbackFormValues, context: FeedbackSubmitContext): CreateFeedbackInput => {
    const payload: CreateFeedbackInput = {
        type: values.type,
        title: values.title,
        message: values.message,
        language: context.language,
    };

    if (context.isGuest) payload.email = values.email;
    if (values.type !== 'bug') return payload;

    return {
        ...payload,
        page: context.page,
        appVersion: context.appVersion,
        userAgent: context.userAgent,
        screenSize: context.screenSize,
    };
};
