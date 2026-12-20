import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { createFeedbackSchema, replyToFeedbackSchema } from '@remindme/contracts/feedback';

import { validate } from '../../middleware/validate.js';

const BASE_BODY = { type: 'idea', title: 'Great app', message: 'Please add dark mode', email: 'guest@example.com' };
const BASE_REPLY = { title: 'Re: Great app', message: 'Dark mode is planned.' };

/** Runs the route's body validation (`POST /feedback`) and returns the error the middleware passed on, if any. */
function validateBody(body: unknown) {
    const next = vi.fn();
    validate({ body: createFeedbackSchema })({ body } as Request, {} as Response, next as NextFunction);
    return next.mock.calls[0]?.[0];
}

/** Runs the route's body validation (`POST /admin/feedback/:id/reply`) and returns the error the middleware passed on, if any. */
function validateReplyBody(body: unknown) {
    const next = vi.fn();
    validate({ body: replyToFeedbackSchema })({ body } as Request, {} as Response, next as NextFunction);
    return next.mock.calls[0]?.[0];
}

describe('POST /feedback body validation', () => {
    it('lets a subject and a message at the minimum length through', () => {
        const next = vi.fn();
        validate({ body: createFeedbackSchema })(
            { body: { ...BASE_BODY, title: 'abc', message: 'abcde' } } as Request,
            {} as Response,
            next,
        );

        expect(next).toHaveBeenCalledWith();
    });

    it('answers 422 for a subject of 2 characters', () => {
        expect(validateBody({ ...BASE_BODY, title: 'ab' })).toMatchObject({
            statusCode: 422,
            errors: [{ field: 'title', message: 'Subject must be at least 3 characters' }],
        });
    });

    it('answers 422 for a message of 4 characters', () => {
        expect(validateBody({ ...BASE_BODY, message: 'abcd' })).toMatchObject({
            statusCode: 422,
            errors: [{ field: 'message', message: 'Message must be at least 5 characters' }],
        });
    });

    it('counts the minimum after trimming, so padding with spaces does not pass', () => {
        expect(validateBody({ ...BASE_BODY, title: '  ab  ', message: '   abcd   ' })).toMatchObject({
            statusCode: 422,
            errors: [
                { field: 'title', message: 'Subject must be at least 3 characters' },
                { field: 'message', message: 'Message must be at least 5 characters' },
            ],
        });
    });
});

describe('POST /admin/feedback/:id/reply body validation', () => {
    it('lets a title and a message at the minimum length through', () => {
        expect(validateReplyBody({ title: 'abc', message: 'abcde' })).toBeUndefined();
    });

    it('answers 422 for a title of 2 characters', () => {
        expect(validateReplyBody({ ...BASE_REPLY, title: 'ab' })).toMatchObject({
            statusCode: 422,
            errors: [{ field: 'title', message: 'Title must be at least 3 characters' }],
        });
    });

    it('answers 422 for a message of 4 characters', () => {
        expect(validateReplyBody({ ...BASE_REPLY, message: 'abcd' })).toMatchObject({
            statusCode: 422,
            errors: [{ field: 'message', message: 'Message must be at least 5 characters' }],
        });
    });

    it('counts the minimum after trimming, so padding with spaces does not pass', () => {
        expect(validateReplyBody({ title: '  ab  ', message: '   abcd   ' })).toMatchObject({
            statusCode: 422,
            errors: [
                { field: 'title', message: 'Title must be at least 3 characters' },
                { field: 'message', message: 'Message must be at least 5 characters' },
            ],
        });
    });
});
