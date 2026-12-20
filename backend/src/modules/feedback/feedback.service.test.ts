import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../middleware/auth.js';
import { createFeedback, getFeedback, listFeedback, replyToFeedback, setFeedbackRead } from './feedback.service.js';

const mocks = vi.hoisted(() => ({
    createFeedback: vi.fn(),
    findFeedback: vi.fn(),
    findManyFeedback: vi.fn(),
    countFeedback: vi.fn(),
    updateFeedback: vi.fn(),
    updateManyFeedback: vi.fn(),
    findUser: vi.fn(),
    sendMail: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({
    prisma: {
        feedback: {
            create: mocks.createFeedback,
            findUnique: mocks.findFeedback,
            findMany: mocks.findManyFeedback,
            count: mocks.countFeedback,
            update: mocks.updateFeedback,
            updateMany: mocks.updateManyFeedback,
        },
        user: { findUnique: mocks.findUser },
    },
}));

vi.mock('../../lib/mailer.js', () => ({
    sendMail: mocks.sendMail,
    buildAppAssetUrl: (baseUrl: string, path: string) => `${baseUrl}${path}`,
}));

vi.mock('../../config/env.js', () => ({
    env: { APP_URL: 'https://app.test' },
}));

const USER_ID = '6f1c2b8e-0000-4000-8000-000000000001';
const ADMIN_ID = '6f1c2b8e-0000-4000-8000-000000000002';
const FEEDBACK_ID = '7a2d3c9f-0000-4000-8000-000000000003';
const NOW = new Date('2026-12-20T10:00:00Z');
const EARLIER = new Date('2026-12-19T08:00:00Z');

const SIGNED_IN: AuthUser = { id: USER_ID, roles: ['user'], permissions: ['content:manage_own'] };

/** One stored feedback row, as Prisma returns it. */
function storedRow(overrides: Record<string, unknown> = {}) {
    return {
        id: FEEDBACK_ID,
        type: 'idea',
        title: 'Great app',
        message: 'Please add dark mode',
        email: 'guest@example.com',
        language: 'en',
        userId: null,
        page: null,
        appVersion: null,
        userAgent: null,
        screenSize: null,
        readAt: null,
        replyTitle: null,
        replyMessage: null,
        repliedAt: null,
        repliedById: null,
        createdAt: NOW,
        ...overrides,
    };
}

const BUG_CONTEXT = {
    page: '/player',
    appVersion: '1.0.0',
    userAgent: 'Mozilla/5.0',
    screenSize: '1440x900',
};

const BASE_INPUT = { title: 'Something broke', message: 'The player hangs' };

/** Counts answered by the shape of the query: no filter is the whole inbox, `readAt: null` alone is unread. */
function givenCounts({ all, unread, matching }: { all: number; unread: number; matching: number }) {
    mocks.countFeedback.mockImplementation(async (args?: { where?: Record<string, unknown> }) => {
        const where = args?.where ?? {};
        if (Object.keys(where).length === 0) return all;
        if (Object.keys(where).length === 1 && 'readAt' in where) return unread;
        return matching;
    });
}

afterEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
});

describe('createFeedback', () => {
    it('stores a guest message with the email the guest gave, in lower case', async () => {
        mocks.createFeedback.mockResolvedValue({ id: FEEDBACK_ID });

        const created = await createFeedback(undefined, {
            type: 'idea',
            ...BASE_INPUT,
            email: 'Guest@Example.com',
            language: 'en',
        });

        expect(created).toEqual({ id: FEEDBACK_ID });
        expect(mocks.createFeedback).toHaveBeenCalledWith({
            data: expect.objectContaining({
                type: 'idea',
                title: 'Something broke',
                message: 'The player hangs',
                email: 'guest@example.com',
                language: 'en',
                userId: null,
            }),
            select: { id: true },
        });
    });

    it('refuses a guest who gives no email, and writes nothing', async () => {
        await expect(createFeedback(undefined, { type: 'idea', ...BASE_INPUT })).rejects.toMatchObject({
            statusCode: 422,
            errors: [{ field: 'email' }],
        });

        expect(mocks.createFeedback).not.toHaveBeenCalled();
    });

    it("takes a signed-in user's email from the account and ignores one sent in the body", async () => {
        mocks.findUser.mockResolvedValue({ email: 'account@example.com' });
        mocks.createFeedback.mockResolvedValue({ id: FEEDBACK_ID });

        await createFeedback(SIGNED_IN, { type: 'other', ...BASE_INPUT, email: 'spoof@example.com' });

        expect(mocks.findUser).toHaveBeenCalledWith({ where: { id: USER_ID }, select: { email: true } });
        expect(mocks.createFeedback).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ email: 'account@example.com', userId: USER_ID }),
            }),
        );
    });

    it('stores the page, app version, browser and screen size for a bug', async () => {
        mocks.createFeedback.mockResolvedValue({ id: FEEDBACK_ID });

        await createFeedback(undefined, { type: 'bug', ...BASE_INPUT, email: 'guest@example.com', ...BUG_CONTEXT });

        expect(mocks.createFeedback).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining(BUG_CONTEXT) }),
        );
    });

    it('drops the context fields for an idea or other message', async () => {
        mocks.createFeedback.mockResolvedValue({ id: FEEDBACK_ID });

        await createFeedback(undefined, { type: 'idea', ...BASE_INPUT, email: 'guest@example.com', ...BUG_CONTEXT });

        expect(mocks.createFeedback).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ page: null, appVersion: null, userAgent: null, screenSize: null }),
            }),
        );
    });

    it('stores the page language as sent, and uk when none was sent', async () => {
        mocks.createFeedback.mockResolvedValue({ id: FEEDBACK_ID });

        await createFeedback(undefined, { type: 'idea', ...BASE_INPUT, email: 'guest@example.com' });

        expect(mocks.createFeedback).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ language: 'uk' }) }),
        );
    });
});

describe('listFeedback', () => {
    it('lists the whole inbox newest first, 5 per page, with counts for all and unread', async () => {
        mocks.findManyFeedback.mockResolvedValue([storedRow()]);
        givenCounts({ all: 12, unread: 4, matching: 12 });

        const list = await listFeedback({ page: 1, pageSize: 5 });

        expect(mocks.findManyFeedback).toHaveBeenCalledWith({
            where: {},
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: 0,
            take: 5,
        });
        expect(list).toMatchObject({
            page: 1,
            pageSize: 5,
            totalItems: 12,
            totalPages: 3,
            counts: { all: 12, unread: 4 },
        });
        expect(list.items[0]).toMatchObject({
            id: FEEDBACK_ID,
            readAt: null,
            reply: null,
            createdAt: NOW.toISOString(),
        });
    });

    it('applies the type and unread filters and the page offset, and counts the matching rows', async () => {
        mocks.findManyFeedback.mockResolvedValue([]);
        givenCounts({ all: 12, unread: 4, matching: 2 });

        const list = await listFeedback({ page: 2, pageSize: 5, type: 'bug', unread: true });

        expect(mocks.findManyFeedback).toHaveBeenCalledWith({
            where: { type: 'bug', readAt: null },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: 5,
            take: 5,
        });
        expect(list).toMatchObject({ page: 2, totalItems: 2, totalPages: 1, counts: { all: 12, unread: 4 } });
    });

    it('does not filter on unread when unread is false', async () => {
        mocks.findManyFeedback.mockResolvedValue([]);
        givenCounts({ all: 0, unread: 0, matching: 0 });

        await listFeedback({ page: 1, pageSize: 5, unread: false });

        expect(mocks.findManyFeedback).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
    });
});

describe('getFeedback', () => {
    it('marks an unread message read when it is opened', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow());
        mocks.updateFeedback.mockResolvedValue(storedRow({ readAt: NOW }));

        const opened = await getFeedback(FEEDBACK_ID);

        expect(mocks.updateFeedback).toHaveBeenCalledWith({
            where: { id: FEEDBACK_ID },
            data: { readAt: expect.any(Date) },
        });
        expect(opened.readAt).toBe(NOW.toISOString());
    });

    it('leaves a message that is already read as it is', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow({ readAt: EARLIER }));

        const opened = await getFeedback(FEEDBACK_ID);

        expect(mocks.updateFeedback).not.toHaveBeenCalled();
        expect(opened.readAt).toBe(EARLIER.toISOString());
    });

    it('answers 404 for an unknown id', async () => {
        mocks.findFeedback.mockResolvedValue(null);

        await expect(getFeedback(FEEDBACK_ID)).rejects.toMatchObject({ statusCode: 404 });
    });
});

describe('setFeedbackRead', () => {
    it('clears the read time to mark a message unread again', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow({ readAt: NOW }));
        mocks.updateFeedback.mockResolvedValue(storedRow({ readAt: null }));

        const updated = await setFeedbackRead(FEEDBACK_ID, false);

        expect(mocks.updateFeedback).toHaveBeenCalledWith({ where: { id: FEEDBACK_ID }, data: { readAt: null } });
        expect(updated.readAt).toBeNull();
    });

    it('keeps the first read time when a read message is marked read again', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow({ readAt: EARLIER }));
        mocks.updateFeedback.mockResolvedValue(storedRow({ readAt: EARLIER }));

        await setFeedbackRead(FEEDBACK_ID, true);

        expect(mocks.updateFeedback).toHaveBeenCalledWith({ where: { id: FEEDBACK_ID }, data: { readAt: EARLIER } });
    });
});

describe('replyToFeedback', () => {
    const REPLY = { title: 'Re: Great app', message: 'Thanks,\nwe are on it.' };

    it('emails the sender in the language of their page and stores the reply', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow({ language: 'uk', email: 'sender@example.com' }));
        mocks.updateManyFeedback.mockResolvedValue({ count: 1 });
        mocks.sendMail.mockResolvedValue(undefined);

        const replied = await replyToFeedback(FEEDBACK_ID, ADMIN_ID, REPLY);

        expect(mocks.updateManyFeedback).toHaveBeenCalledWith({
            where: { id: FEEDBACK_ID, repliedAt: null },
            data: {
                replyTitle: REPLY.title,
                replyMessage: REPLY.message,
                repliedAt: expect.any(Date),
                repliedById: ADMIN_ID,
            },
        });
        expect(mocks.sendMail).toHaveBeenCalledWith({
            to: 'sender@example.com',
            subject: REPLY.title,
            text: expect.any(String),
            html: expect.stringContaining('lang="uk"'),
        });
        expect(replied.reply).toMatchObject({ title: REPLY.title, message: REPLY.message });
    });

    it('refuses a second reply without sending anything', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow({ repliedAt: EARLIER, replyTitle: 'Re: x', replyMessage: 'y' }));

        await expect(replyToFeedback(FEEDBACK_ID, ADMIN_ID, REPLY)).rejects.toMatchObject({ statusCode: 409 });

        expect(mocks.updateManyFeedback).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
    });

    it('refuses when another admin claimed the reply first, and sends nothing', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow());
        mocks.updateManyFeedback.mockResolvedValue({ count: 0 });

        await expect(replyToFeedback(FEEDBACK_ID, ADMIN_ID, REPLY)).rejects.toMatchObject({ statusCode: 409 });

        expect(mocks.sendMail).not.toHaveBeenCalled();
    });

    it('releases the claim when the mail fails, and passes the error on', async () => {
        mocks.findFeedback.mockResolvedValue(storedRow());
        mocks.updateManyFeedback.mockResolvedValue({ count: 1 });
        mocks.sendMail.mockRejectedValue(new Error('Resend rejected the email'));

        await expect(replyToFeedback(FEEDBACK_ID, ADMIN_ID, REPLY)).rejects.toThrow('Resend rejected the email');

        expect(mocks.updateManyFeedback).toHaveBeenLastCalledWith({
            where: { id: FEEDBACK_ID, repliedAt: expect.any(Date) },
            data: { replyTitle: null, replyMessage: null, repliedAt: null, repliedById: null },
        });
    });
});
