import type { Feedback, Prisma } from '@prisma/client';
import { DEFAULT_LANGUAGE, type Language } from '@remindme/contracts/auth';
import type {
    AdminFeedback,
    AdminFeedbackListQuery,
    AdminFeedbackListResponse,
    CreateFeedbackInput,
    CreateFeedbackResponse,
    ReplyToFeedbackInput,
} from '@remindme/contracts/feedback';
import { MessageKey } from '@remindme/contracts/messages';

import { env } from '../../config/env.js';
import { conflict, notFound, unauthorized, validationError } from '../../lib/errors.js';
import { buildAppAssetUrl, sendMail } from '../../lib/mailer.js';
import { getPaginationSkip, toPaginatedResponse } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import type { AuthUser } from '../../middleware/auth.js';
import { replyFeedbackTemplate } from './emails/reply-feedback.js';

const ALREADY_REPLIED = 'This message has already been answered';

function toFeedbackDto(row: Feedback): AdminFeedback {
    const reply =
        row.repliedAt && row.replyTitle !== null && row.replyMessage !== null
            ? { title: row.replyTitle, message: row.replyMessage, repliedAt: row.repliedAt.toISOString() }
            : null;

    return {
        id: row.id,
        type: row.type,
        title: row.title,
        message: row.message,
        email: row.email,
        language: row.language as Language,
        userId: row.userId,
        page: row.page,
        appVersion: row.appVersion,
        userAgent: row.userAgent,
        screenSize: row.screenSize,
        readAt: row.readAt?.toISOString() ?? null,
        createdAt: row.createdAt.toISOString(),
        reply,
    };
}

async function findFeedbackOrThrow(id: string): Promise<Feedback> {
    const row = await prisma.feedback.findUnique({ where: { id } });
    if (!row) {
        throw notFound('Feedback not found');
    }
    return row;
}

/**
 * The address the reply goes to. A signed-in user's account email is used and any email in the body is ignored;
 * a guest must have given one.
 */
async function senderEmail(user: AuthUser | undefined, guestEmail: string | undefined): Promise<string> {
    if (user) {
        const account = await prisma.user.findUnique({ where: { id: user.id }, select: { email: true } });
        if (!account) {
            throw unauthorized(MessageKey.AUTH_INVALID_SESSION);
        }
        return account.email;
    }

    if (!guestEmail) {
        throw validationError([{ field: 'email', message: 'Email is required' }]);
    }
    return guestEmail.toLowerCase();
}

/** Stores one message. Page, app version, browser and screen size are kept for bug reports only. */
export async function createFeedback(
    user: AuthUser | undefined,
    input: CreateFeedbackInput,
): Promise<CreateFeedbackResponse> {
    const email = await senderEmail(user, input.email);
    const context =
        input.type === 'bug'
            ? {
                  page: input.page ?? null,
                  appVersion: input.appVersion ?? null,
                  userAgent: input.userAgent ?? null,
                  screenSize: input.screenSize ?? null,
              }
            : { page: null, appVersion: null, userAgent: null, screenSize: null };

    const row = await prisma.feedback.create({
        data: {
            type: input.type,
            title: input.title,
            message: input.message,
            email,
            language: input.language ?? DEFAULT_LANGUAGE,
            userId: user?.id ?? null,
            ...context,
        },
        select: { id: true },
    });

    return { id: row.id };
}

/** Newest first. `counts` covers the whole inbox, whatever the filters. */
export async function listFeedback(query: AdminFeedbackListQuery): Promise<AdminFeedbackListResponse> {
    const where: Prisma.FeedbackWhereInput = {};
    if (query.type) {
        where.type = query.type;
    }
    if (query.unread) {
        where.readAt = null;
    }

    const [rows, totalItems, all, unread] = await Promise.all([
        prisma.feedback.findMany({
            where,
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            skip: getPaginationSkip(query),
            take: query.pageSize,
        }),
        prisma.feedback.count({ where }),
        prisma.feedback.count(),
        prisma.feedback.count({ where: { readAt: null } }),
    ]);

    return {
        ...toPaginatedResponse(
            rows.map((row) => toFeedbackDto(row)),
            totalItems,
            query,
        ),
        counts: { all, unread },
    };
}

/** Opening a message marks it read; a message that is already read is returned as it is. */
export async function getFeedback(id: string): Promise<AdminFeedback> {
    const row = await findFeedbackOrThrow(id);
    if (row.readAt) {
        return toFeedbackDto(row);
    }
    const updated = await prisma.feedback.update({ where: { id }, data: { readAt: new Date() } });
    return toFeedbackDto(updated);
}

/** `read: true` marks the message read (keeping the first read time); `read: false` marks it unread again. */
export async function setFeedbackRead(id: string, read: boolean): Promise<AdminFeedback> {
    const row = await findFeedbackOrThrow(id);
    const readAt = read ? (row.readAt ?? new Date()) : null;
    const updated = await prisma.feedback.update({ where: { id }, data: { readAt } });
    return toFeedbackDto(updated);
}

/**
 * Emails the sender the admin's reply and stores it on the message; a message is answered once. The reply is claimed in
 * the database before the mail goes out, so two admins answering at the same moment can't both send one. If the mail
 * fails, the claim is released and the error is thrown.
 */
export async function replyToFeedback(
    id: string,
    adminId: string,
    input: ReplyToFeedbackInput,
): Promise<AdminFeedback> {
    const row = await findFeedbackOrThrow(id);
    if (row.repliedAt) {
        throw conflict(ALREADY_REPLIED);
    }

    const repliedAt = new Date();
    const claimed = await prisma.feedback.updateMany({
        where: { id, repliedAt: null },
        data: { replyTitle: input.title, replyMessage: input.message, repliedAt, repliedById: adminId },
    });
    if (claimed.count === 0) {
        throw conflict(ALREADY_REPLIED);
    }

    try {
        await sendMail({
            to: row.email,
            ...replyFeedbackTemplate({
                title: input.title,
                message: input.message,
                language: row.language as Language,
                logoUrl: buildAppAssetUrl(env.APP_URL, '/logo192.png'),
                appUrl: env.APP_URL,
            }),
        });
    } catch (error) {
        await prisma.feedback.updateMany({
            where: { id, repliedAt },
            data: { replyTitle: null, replyMessage: null, repliedAt: null, repliedById: null },
        });
        throw error;
    }

    return toFeedbackDto({
        ...row,
        replyTitle: input.title,
        replyMessage: input.message,
        repliedAt,
        repliedById: adminId,
    });
}
