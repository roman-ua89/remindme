import bcrypt from 'bcrypt';

import type {
    ChangePasswordInput,
    ConfirmEmailChangeInput,
    DeleteAccountInput,
    Language,
    RequestEmailChangeInput,
    UpdateProfileInput,
    User,
} from '@remindme/contracts/auth';
import { MessageKey, messages, type MessageKeyValue } from '@remindme/contracts/messages';

import { env } from '../../config/env.js';
import { runInBackground } from '../../lib/background.js';
import { isCommonPassword } from '../../lib/common-passwords.js';
import { badRequestKey, conflict, keyedFieldError, notFound, unauthorized, validationError } from '../../lib/errors.js';
import { buildAppAssetUrl, buildAppLink, sendMail } from '../../lib/mailer.js';
import { prisma } from '../../lib/prisma.js';
import { storage } from '../../lib/storage.js';
import { BCRYPT_COST, getUserAuthProfile, isUniqueViolation, maybePruneExpiredTokens } from './auth.service.js';
import { confirmEmailChangeTemplate } from './emails/confirm-email-change.js';
import { emailChangedNoticeTemplate } from './emails/email-changed-notice.js';
import { passwordChangedNoticeTemplate } from './emails/password-changed-notice.js';
import { hashToken, newOneTimeToken } from './tokens.js';

const EMAIL_CHANGE_TTL_MS = 24 * 60 * 60 * 1000;
const ADMIN_ROLE_CODE = 'admin';
// The logos and links in these mails point at the web app, so APP_URL must be a public origin (see auth.service.ts).
const EMAIL_LOGO_URL = buildAppAssetUrl(env.APP_URL, '/logo192.png');
const LOGIN_URL = buildAppAssetUrl(env.APP_URL, '/?auth=login');

type KeyedAnswer = { message: string; messageKey: string };

function answer(messageKey: MessageKeyValue): KeyedAnswer {
    return { message: messages[messageKey], messageKey };
}

/**
 * The latest unused, unexpired change request of the user, with the account's language: the one whose link still waits
 * to be opened.
 */
function findPendingChange(userId: string) {
    return prisma.emailChangeToken.findFirst({
        where: { userId, usedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' },
        select: { newEmail: true, user: { select: { language: true } } },
    });
}

/**
 * Spends every unused change link of the user and issues one for `newEmail`, in one transaction, so only the newest link
 * works. Returns the raw token that goes in the email; only its hash is stored.
 */
async function issueChangeLink(userId: string, newEmail: string): Promise<string> {
    const issued = newOneTimeToken(EMAIL_CHANGE_TTL_MS);

    await prisma.$transaction(async (tx) => {
        await tx.emailChangeToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });
        await tx.emailChangeToken.create({
            data: { userId, tokenHash: issued.tokenHash, newEmail, expiresAt: issued.expiresAt },
        });
    });

    return issued.rawToken;
}

/**
 * Emails the confirmation link to the new address, in the account's language. Runs after the response; a failed send is
 * only logged.
 */
function sendChangeLink(newEmail: string, language: Language, rawToken: string): void {
    runInBackground('Email change email', async () => {
        await maybePruneExpiredTokens();
        const link = buildAppLink(env.APP_URL, '/auth/confirm-email-change', rawToken);
        await sendMail({
            to: newEmail,
            ...confirmEmailChangeTemplate({ link, logoUrl: EMAIL_LOGO_URL, language }),
        });
    });
}

/** Saves the display name (null removes it) and returns the refreshed profile. */
export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
    await prisma.user.update({
        where: { id: userId },
        data: { displayName: input.displayName },
    });

    return getUserAuthProfile(userId);
}

/**
 * Starts an email change: checks the current password, then emails a confirmation link to the new address.
 * The account keeps its current email until that link is opened.
 */
export async function requestEmailChange(userId: string, input: RequestEmailChangeInput): Promise<KeyedAnswer> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, passwordHash: true, isActive: true, language: true },
    });

    if (!user || !user.isActive) {
        throw unauthorized();
    }

    // The password is checked before the addresses, so nobody learns whether an address is registered without it.
    const passwordValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!passwordValid) {
        throw validationError([keyedFieldError('currentPassword', MessageKey.AUTH_INVALID_CURRENT_PASSWORD)]);
    }

    const newEmail = input.newEmail.toLowerCase();
    if (newEmail === user.email) {
        throw conflict(MessageKey.AUTH_EMAIL_UNCHANGED);
    }

    const taken = await prisma.user.findUnique({ where: { email: newEmail }, select: { id: true } });
    if (taken) {
        throw conflict(MessageKey.AUTH_EMAIL_ALREADY_REGISTERED);
    }

    const rawToken = await issueChangeLink(userId, newEmail);
    sendChangeLink(newEmail, user.language as Language, rawToken);

    return answer(MessageKey.AUTH_EMAIL_CHANGE_SENT);
}

/** Sends a new confirmation link to the address that is already pending. The older link stops working. */
export async function resendEmailChange(userId: string): Promise<KeyedAnswer> {
    const pending = await findPendingChange(userId);
    if (!pending) {
        throw notFound('No email change is waiting for confirmation');
    }

    const rawToken = await issueChangeLink(userId, pending.newEmail);
    sendChangeLink(pending.newEmail, pending.user.language as Language, rawToken);

    return answer(MessageKey.AUTH_EMAIL_CHANGE_SENT);
}

/** Withdraws the pending change: its link stops working and the banner goes away. Succeeds when nothing is pending. */
export async function cancelEmailChange(userId: string): Promise<KeyedAnswer> {
    await prisma.emailChangeToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: new Date() } });

    return answer(MessageKey.AUTH_EMAIL_CHANGE_CANCELLED);
}

/**
 * Opens the link sent to the new address: switches the account to that address, marks it verified and bumps tokenVersion,
 * which signs out every session. The old address gets a notice. Returns the new tokenVersion, so the route can keep the
 * browser that opened the link signed in.
 */
export async function confirmEmailChange(
    input: ConfirmEmailChangeInput,
): Promise<KeyedAnswer & { userId: string; tokenVersion: number }> {
    const change = await prisma.emailChangeToken.findUnique({
        where: { tokenHash: hashToken(input.token) },
        include: { user: { select: { email: true, isActive: true, language: true } } },
    });

    if (!change || change.usedAt || change.expiresAt < new Date() || !change.user.isActive) {
        throw badRequestKey(MessageKey.AUTH_INVALID_EMAIL_CHANGE_TOKEN);
    }

    const { userId, newEmail } = change;
    const oldEmail = change.user.email;
    const language = change.user.language as Language;
    const now = new Date();

    let updated: { tokenVersion: number } | null;
    try {
        updated = await prisma.$transaction(async (tx) => {
            // Claims this link. A second request with the same link waits for this one, then finds it used.
            const { count } = await tx.emailChangeToken.updateMany({
                where: { id: change.id, usedAt: null },
                data: { usedAt: now },
            });
            if (count === 0) return null;

            // Spends the user's other unused change links too.
            await tx.emailChangeToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });

            return tx.user.update({
                where: { id: userId },
                data: { email: newEmail, emailVerifiedAt: now, tokenVersion: { increment: 1 } },
                select: { tokenVersion: true },
            });
        });
    } catch (error) {
        // Another account took the address after this change was requested. The transaction rolled back.
        if (isUniqueViolation(error)) {
            throw conflict(MessageKey.AUTH_EMAIL_ALREADY_REGISTERED);
        }
        throw error;
    }

    if (!updated) {
        throw badRequestKey(MessageKey.AUTH_INVALID_EMAIL_CHANGE_TOKEN);
    }

    // Sent after the response. Only the old address gets this notice, so the previous owner hears about the change.
    runInBackground('Email change notice', async () => {
        await sendMail({
            to: oldEmail,
            ...emailChangedNoticeTemplate({ newEmail, loginUrl: LOGIN_URL, logoUrl: EMAIL_LOGO_URL, language }),
        });
    });

    return { userId, tokenVersion: updated.tokenVersion, ...answer(MessageKey.AUTH_EMAIL_CHANGED) };
}

/**
 * Changes the password after checking the current one. Bumps tokenVersion, which signs out every session, and spends the
 * unused reset links, so an older link can't undo the change. If tokenVersion moved since it was read (a parallel change
 * already ended this session), nothing is written and the request fails with 401. Returns the new tokenVersion, so the
 * route can keep the browser that made the change signed in.
 */
export async function changePassword(
    userId: string,
    input: ChangePasswordInput,
): Promise<KeyedAnswer & { tokenVersion: number }> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, passwordHash: true, isActive: true, tokenVersion: true, language: true },
    });

    if (!user || !user.isActive) {
        throw unauthorized();
    }

    const passwordValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!passwordValid) {
        throw validationError([keyedFieldError('currentPassword', MessageKey.AUTH_INVALID_CURRENT_PASSWORD)]);
    }

    if (input.newPassword === input.currentPassword) {
        throw validationError([keyedFieldError('newPassword', MessageKey.AUTH_PASSWORD_UNCHANGED)]);
    }

    if (isCommonPassword(input.newPassword)) {
        throw validationError([keyedFieldError('newPassword', MessageKey.AUTH_PASSWORD_COMMON)]);
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_COST);
    const now = new Date();

    await prisma.$transaction(async (tx) => {
        // Writes only if tokenVersion is still the one read above. A parallel password change, reset, email change or
        // logout-everywhere bumped it and already ended this session, so this request fails as signed out (401).
        const { count } = await tx.user.updateMany({
            where: { id: userId, tokenVersion: user.tokenVersion },
            data: { passwordHash, tokenVersion: { increment: 1 } },
        });
        if (count === 0) {
            throw unauthorized();
        }
        // Spends the unused reset links, so a link requested before this change can't replace the new password.
        await tx.passwordResetToken.updateMany({ where: { userId, usedAt: null }, data: { usedAt: now } });
    });

    // Sent after the response. The notice goes to the account address, so the owner hears about the change.
    runInBackground('Password change notice', async () => {
        await sendMail({
            to: user.email,
            ...passwordChangedNoticeTemplate({
                loginUrl: LOGIN_URL,
                logoUrl: EMAIL_LOGO_URL,
                language: user.language as Language,
            }),
        });
    });

    return { tokenVersion: user.tokenVersion + 1, ...answer(MessageKey.AUTH_PASSWORD_CHANGED) };
}

/**
 * Deletes the account and everything it owns, after checking the password and the typed email. The last active admin
 * can't delete themselves, so the app always keeps someone with `users:manage`.
 *
 * `topics.category_id` is ON DELETE RESTRICT, so the topics go first (their cards, blocks and list rows cascade), then
 * the categories, then the user row, whose delete cascades roles, tokens, media assets and daily activity. Stored image
 * files are removed after the commit; a failed file delete is only logged.
 */
export async function deleteAccount(userId: string, input: DeleteAccountInput): Promise<KeyedAnswer> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            email: true,
            passwordHash: true,
            isActive: true,
            userRoles: { select: { role: { select: { code: true } } } },
        },
    });

    if (!user || !user.isActive) {
        throw unauthorized();
    }

    const passwordValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
    if (!passwordValid) {
        throw validationError([keyedFieldError('currentPassword', MessageKey.AUTH_INVALID_CURRENT_PASSWORD)]);
    }

    if (input.confirmEmail.toLowerCase() !== user.email.toLowerCase()) {
        throw validationError([keyedFieldError('confirmEmail', MessageKey.AUTH_CONFIRM_EMAIL_MISMATCH)]);
    }

    const isAdmin = user.userRoles.some((userRole) => userRole.role.code === ADMIN_ROLE_CODE);
    if (isAdmin) {
        const otherAdmins = await prisma.user.count({
            where: {
                id: { not: userId },
                isActive: true,
                userRoles: { some: { role: { code: ADMIN_ROLE_CODE } } },
            },
        });
        if (otherAdmins === 0) {
            throw conflict(MessageKey.AUTH_LAST_ADMIN);
        }
    }

    const assets = await prisma.mediaAsset.findMany({ where: { userId }, select: { storageKey: true } });
    const storageKeys = assets.map((asset) => asset.storageKey);

    // A batch transaction, not an interactive one: the cascades of a large library can outrun the interactive 5 s timeout.
    await prisma.$transaction([
        prisma.topic.deleteMany({ where: { category: { userId } } }),
        prisma.category.deleteMany({ where: { userId } }),
        prisma.user.delete({ where: { id: userId } }),
    ]);

    if (storageKeys.length > 0) {
        runInBackground('Deleted account media cleanup', async () => {
            const results = await Promise.allSettled(storageKeys.map((key) => storage.delete(key)));
            const failed = results.filter((result) => result.status === 'rejected').length;
            if (failed > 0) {
                throw new Error(`${failed} of ${storageKeys.length} stored files could not be deleted`);
            }
        });
    }

    return answer(MessageKey.AUTH_ACCOUNT_DELETED);
}
