import { describe, expect, it } from 'vitest';

import type { FeedbackFormValues } from '@/features/feedback/schemas';
import type { FeedbackSubmitContext } from '@/features/feedback/utils/build-feedback-payload';
import { buildFeedbackPayload } from '@/features/feedback/utils/build-feedback-payload';

const FORM: FeedbackFormValues = { type: 'idea', title: 'Dark mode', message: 'Please add a dark theme.', email: 'guest@example.com' };

const GUEST: FeedbackSubmitContext = {
    isGuest: true,
    page: '/categories',
    language: 'uk',
    appVersion: '1.0.0',
    userAgent: 'Test browser',
    screenSize: '1440x900',
};

const SIGNED_IN: FeedbackSubmitContext = { ...GUEST, isGuest: false };

const CONTEXT_FIELDS = ['page', 'appVersion', 'userAgent', 'screenSize'];

describe('buildFeedbackPayload', () => {
    it('sends the type, subject, message and current language for an idea', () => {
        expect(buildFeedbackPayload(FORM, GUEST)).toEqual({
            type: 'idea',
            title: 'Dark mode',
            message: 'Please add a dark theme.',
            language: 'uk',
            email: 'guest@example.com',
        });
    });

    it('attaches no browser context to an idea or an other message', () => {
        for (const type of ['idea', 'other'] as const) {
            const payload = buildFeedbackPayload({ ...FORM, type }, GUEST);

            for (const field of CONTEXT_FIELDS) expect(payload).not.toHaveProperty(field);
        }
    });

    it('attaches the page, app version, browser and screen size to a bug', () => {
        expect(buildFeedbackPayload({ ...FORM, type: 'bug' }, GUEST)).toEqual({
            type: 'bug',
            title: 'Dark mode',
            message: 'Please add a dark theme.',
            language: 'uk',
            email: 'guest@example.com',
            page: '/categories',
            appVersion: '1.0.0',
            userAgent: 'Test browser',
            screenSize: '1440x900',
        });
    });

    it('leaves the page out of a bug sent without a page', () => {
        const payload = buildFeedbackPayload({ ...FORM, type: 'bug' }, { ...GUEST, page: undefined });

        expect(payload.page).toBeUndefined();
        expect(payload.appVersion).toBe('1.0.0');
    });

    it('sends the email only for a guest', () => {
        expect(buildFeedbackPayload(FORM, SIGNED_IN)).not.toHaveProperty('email');
    });

    it('keeps the context rule for a signed-in bug as well', () => {
        const payload = buildFeedbackPayload({ ...FORM, type: 'bug' }, SIGNED_IN);

        expect(payload).not.toHaveProperty('email');
        expect(payload.screenSize).toBe('1440x900');
    });

    it('sends the language the page was shown in', () => {
        expect(buildFeedbackPayload(FORM, { ...GUEST, language: 'en' }).language).toBe('en');
    });
});
