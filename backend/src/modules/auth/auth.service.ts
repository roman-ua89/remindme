import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';

import type {
    ForgotPasswordInput,
    Language,
    LoginInput,
    RegisterInput,
    ResendVerificationInput,
    ResetPasswordInput,
    UpdateUserSettingsInput,
    User,
    VerifyEmailInput,
} from '@remindme/contracts/auth';
import { DEFAULT_LANGUAGE } from '@remindme/contracts/auth';
import { MessageKey, messages } from '@remindme/contracts/messages';

import { env } from '../../config/env.js';
import { runInBackground } from '../../lib/background.js';
import { isCommonPassword } from '../../lib/common-passwords.js';
import { prisma } from '../../lib/prisma.js';
import { badRequestKey, conflict, keyedFieldError, unauthorized, validationError } from '../../lib/errors.js';
import { signToken } from '../../lib/jwt.js';
import { buildAppAssetUrl, buildAppLink, sendMail } from '../../lib/mailer.js';
import { resetPasswordTemplate } from './emails/reset-password.js';
import { verifyEmailTemplate } from './emails/verify-email.js';
import { hashToken, newOneTimeToken } from './tokens.js';

export const BCRYPT_COST = 12;
/**
 * A bcrypt hash (cost 12, like real ones) of a random value that was thrown away, so no password matches it.
 * Login compares against it when the email has no active account, so an unknown email takes as long as a wrong
 * password and the response time doesn't reveal which emails are registered.
 */
const DUMMY_PASSWORD_HASH = '$2b$12$vNrmtqzjlwVOpGjSYdE8du8bqCWLJiufFEHhVir9WUAxkA84dsq6O';
const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
/** Share of new email tokens that also delete expired ones, so the email token tables don't grow forever. */
const TOKEN_PRUNE_PROBABILITY = 0.01;
// The logo in the email header. Mail clients fetch it from the web app, so APP_URL must be a public origin.
const EMAIL_LOGO_URL = buildAppAssetUrl(env.APP_URL, '/logo192.png');

/** A new verification token: the raw value goes in the email, only its hash is stored. */
function newEmailVerificationToken() {
    return newOneTimeToken(EMAIL_VERIFICATION_TTL_MS);
}

/**
 * Sometimes deletes every expired email token, used or not, from all three token tables; called wherever a token is
 * created. Cleanup only: a failure is logged and the task it rode on goes on.
 */
export async function maybePruneExpiredTokens(): Promise<void> {
    if (Math.random() >= TOKEN_PRUNE_PROBABILITY) return;

    const now = new Date();
    try {
        await prisma.emailVerificationToken.deleteMany({ where: { expiresAt: { lt: now } } });
        await prisma.passwordResetToken.deleteMany({ where: { expiresAt: { lt: now } } });
        await prisma.emailChangeToken.deleteMany({ where: { expiresAt: { lt: now } } });
    } catch (error) {
        console.error('auth: failed to prune expired tokens', error);
    }
}

/**
 * Emails the verification link, in the account's language. Throws when the mail driver fails; the caller decides whether
 * that matters.
 */
async function sendVerificationEmail(account: { email: string; language: string }, rawToken: string): Promise<void> {
    const link = buildAppLink(env.APP_URL, '/auth/verify-email', rawToken);
    await sendMail({
        to: account.email,
        ...verifyEmailTemplate({ link, logoUrl: EMAIL_LOGO_URL, language: account.language as Language }),
    });
}

async function getUserAuthProfile(userId: string): Promise<User> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            userRoles: {
                include: {
                    role: {
                        include: {
                            rolePermissions: {
                                include: { permission: true },
                            },
                        },
                    },
                },
            },
            // The latest unused, unexpired change request: its link is still waiting to be opened from the new address.
            emailChangeTokens: {
                where: { usedAt: null, expiresAt: { gt: new Date() } },
                orderBy: { createdAt: 'desc' },
                take: 1,
                select: { newEmail: true },
            },
        },
    });

    if (!user || !user.isActive) {
        throw unauthorized();
    }

    const roles = user.userRoles.map((userRole) => userRole.role.code);
    const permissions = [
        ...new Set(
            user.userRoles.flatMap((userRole) =>
                userRole.role.rolePermissions.map((rolePermission) => rolePermission.permission.code),
            ),
        ),
    ];

    return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        emailVerified: user.emailVerifiedAt !== null,
        createdAt: user.createdAt.toISOString(),
        pendingEmail: user.emailChangeTokens[0]?.newEmail ?? null,
        settings: { language: user.language as Language },
        roles,
        permissions,
    };
}

/** Signs a session JWT for the user. Only login starts a session: the email verification link does not. */
async function startSession(userId: string, tokenVersion: number): Promise<{ user: User; token: string }> {
    const profile = await getUserAuthProfile(userId);
    const token = signToken({
        sub: profile.id,
        roles: profile.roles,
        permissions: profile.permissions,
        ver: tokenVersion,
    });

    return { user: profile, token };
}

/** Creates the account and emails the verification link. No session: the user signs in with their password once that link is opened. */
export async function register(input: RegisterInput): Promise<{ message: string; messageKey: string }> {
    // Checked before any database or hashing work.
    if (isCommonPassword(input.password)) {
        throw validationError([keyedFieldError('password', MessageKey.AUTH_PASSWORD_COMMON)]);
    }

    const existing = await prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
    });

    if (existing) {
        throw conflict(MessageKey.AUTH_EMAIL_ALREADY_REGISTERED);
    }

    const userRole = await prisma.role.findUnique({
        where: { code: 'user' },
    });

    if (!userRole) {
        throw badRequestKey(MessageKey.AUTH_DEFAULT_ROLE_NOT_CONFIGURED);
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    const verification = newEmailVerificationToken();

    // The user and their first verification token are written in one nested create, so they succeed or fail together.
    let user;
    try {
        user = await prisma.user.create({
            data: {
                email: input.email.toLowerCase(),
                passwordHash,
                displayName: input.displayName ?? null,
                language: input.language ?? DEFAULT_LANGUAGE,
                userRoles: {
                    create: { roleId: userRole.id },
                },
                emailVerificationTokens: {
                    create: {
                        tokenHash: verification.tokenHash,
                        expiresAt: verification.expiresAt,
                    },
                },
            },
        });
    } catch (error) {
        // Two sign-ups with one email at once both pass the lookup above; the unique index stops the slower one.
        if (isUniqueViolation(error)) {
            throw conflict(MessageKey.AUTH_EMAIL_ALREADY_REGISTERED);
        }
        throw error;
    }

    // Sent after the response, like forgot-password and resend, so a slow mail provider doesn't hold up sign-up.
    // A failed send is only logged: registration still succeeds, and the check-email view has a Resend link button.
    const account = { email: user.email, language: user.language };
    runInBackground('Verification email', async () => {
        await maybePruneExpiredTokens();
        await sendVerificationEmail(account, verification.rawToken);
    });

    return {
        message: messages[MessageKey.AUTH_REGISTERED],
        messageKey: MessageKey.AUTH_REGISTERED,
    };
}

/** Prisma's P2002: a write hit a unique index. */
export function isUniqueViolation(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export async function login(input: LoginInput): Promise<{ user: User; token: string }> {
    const user = await prisma.user.findUnique({
        where: { email: input.email.toLowerCase() },
    });

    // Always exactly one bcrypt compare, so unknown, inactive, unverified and real accounts take the same time.
    // An unverified account gets the same answer as a wrong password: its email link has to be opened first.
    const valid = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !user.isActive || !user.emailVerifiedAt || !valid) {
        throw unauthorized(MessageKey.AUTH_INVALID_CREDENTIALS);
    }

    return startSession(user.id, user.tokenVersion);
}

/**
 * Ends every session of the user, on all devices: bumping tokenVersion makes `auth` reject each JWT issued so far,
 * the caller's included. Plain logout only clears this browser's cookie.
 */
export async function logoutEverywhere(userId: string): Promise<{ message: string; messageKey: string }> {
    await prisma.user.update({
        where: { id: userId },
        data: { tokenVersion: { increment: 1 } },
    });

    return {
        message: messages[MessageKey.AUTH_LOGGED_OUT_EVERYWHERE],
        messageKey: MessageKey.AUTH_LOGGED_OUT_EVERYWHERE,
    };
}

export async function getCurrentUser(userId: string): Promise<User> {
    return getUserAuthProfile(userId);
}

/**
 * Saves the settings sent; a key left out keeps its value. Changes no session: a language is not a credential, so
 * tokenVersion stays. Returns the refreshed profile.
 */
export async function updateSettings(userId: string, input: UpdateUserSettingsInput): Promise<User> {
    await prisma.user.update({
        where: { id: userId },
        data: { language: input.language },
    });

    return getUserAuthProfile(userId);
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<{ message: string; messageKey: string }> {
    // Answers before even looking the email up, so the reply and its timing are the same whether or not
    // the account exists. The lookup, token and email run after the response; failures are only logged.
    runInBackground('Password reset email', () => sendPasswordReset(input.email.toLowerCase()));

    return {
        message: messages[MessageKey.AUTH_RESET_EMAIL_SENT],
        messageKey: MessageKey.AUTH_RESET_EMAIL_SENT,
    };
}

/** Saves a reset token and emails its link, if the email has an active account. Runs after forgot-password has answered. */
async function sendPasswordReset(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email } });
    // A deactivated account can't sign in, so a new password would be of no use to it.
    if (!user || !user.isActive) return;

    await maybePruneExpiredTokens();

    const rawToken = crypto.randomBytes(32).toString('hex');

    await prisma.passwordResetToken.create({
        data: {
            userId: user.id,
            tokenHash: hashToken(rawToken),
            expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        },
    });

    const link = buildAppLink(env.APP_URL, '/auth/reset-password', rawToken);
    await sendMail({
        to: user.email,
        ...resetPasswordTemplate({ link, logoUrl: EMAIL_LOGO_URL, language: user.language as Language }),
    });
}

export async function resetPassword(input: ResetPasswordInput): Promise<{ message: string; messageKey: string }> {
    // Checked before the link is looked up, so a refused password leaves the link unused.
    if (isCommonPassword(input.password)) {
        throw validationError([keyedFieldError('password', MessageKey.AUTH_PASSWORD_COMMON)]);
    }

    const resetToken = await prisma.passwordResetToken.findUnique({
        where: { tokenHash: hashToken(input.token) },
        include: { user: { select: { isActive: true } } },
    });

    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date() || !resetToken.user.isActive) {
        throw badRequestKey(MessageKey.AUTH_INVALID_RESET_TOKEN);
    }

    const { userId } = resetToken;
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);
    const now = new Date();

    const claimed = await prisma.$transaction(async (tx) => {
        // Claims this link. A second request with the same link waits for this one, then finds it used,
        // so only one new password is ever saved from one link.
        const { count } = await tx.passwordResetToken.updateMany({
            where: { id: resetToken.id, usedAt: null },
            data: { usedAt: now },
        });
        if (count === 0) return false;

        // Spends every other unused reset link of the user too.
        await tx.passwordResetToken.updateMany({
            where: { userId, usedAt: null },
            data: { usedAt: now },
        });
        // Bumping tokenVersion invalidates every session issued before the reset.
        await tx.user.update({
            where: { id: userId },
            data: { passwordHash, tokenVersion: { increment: 1 } },
        });
        // The reset link proves the user reads that inbox, so it also verifies an unverified email: an account whose
        // verification link was lost can still be recovered and signed in to.
        await tx.user.updateMany({
            where: { id: userId, emailVerifiedAt: null },
            data: { emailVerifiedAt: now },
        });
        return true;
    });

    if (!claimed) {
        throw badRequestKey(MessageKey.AUTH_INVALID_RESET_TOKEN);
    }

    return {
        message: messages[MessageKey.AUTH_PASSWORD_RESET],
        messageKey: MessageKey.AUTH_PASSWORD_RESET,
    };
}

/**
 * Opens the verification link: verifies the email, and nothing more. It starts no session: the user then signs in with
 * their password. So a stranger who registered someone else's email never gets a session out of the owner opening the
 * link, because the owner doesn't know the stranger's password. The link verifies once, and every other unused link of
 * the user is spent with it.
 */
export async function verifyEmail(input: VerifyEmailInput): Promise<{ message: string; messageKey: string }> {
    const verificationToken = await prisma.emailVerificationToken.findUnique({
        where: { tokenHash: hashToken(input.token) },
        include: { user: { select: { isActive: true, emailVerifiedAt: true } } },
    });

    if (!verificationToken || !verificationToken.user.isActive) {
        throw badRequestKey(MessageKey.AUTH_INVALID_VERIFICATION_TOKEN);
    }

    // Opened again (a mail scanner may have opened it first), or the email was verified another way: say so instead of
    // an error. Only the holder of one of the account's own links gets this answer, and it gives no session.
    if (verificationToken.user.emailVerifiedAt) {
        return alreadyVerified();
    }

    if (verificationToken.usedAt || verificationToken.expiresAt < new Date()) {
        throw badRequestKey(MessageKey.AUTH_INVALID_VERIFICATION_TOKEN);
    }

    const { userId } = verificationToken;
    const now = new Date();

    const claimed = await prisma.$transaction(async (tx) => {
        // Claims this link. A second request with the same link waits for this one, then finds it used.
        const { count } = await tx.emailVerificationToken.updateMany({
            where: { id: verificationToken.id, usedAt: null },
            data: { usedAt: now },
        });
        if (count === 0) return false;

        await tx.emailVerificationToken.updateMany({
            where: { userId, usedAt: null },
            data: { usedAt: now },
        });
        // Only an unverified account is stamped, so the first verification time is kept.
        await tx.user.updateMany({
            where: { id: userId, emailVerifiedAt: null },
            data: { emailVerifiedAt: now },
        });
        return true;
    });

    // Claimed by a request that ran at the same time, which verified the account in the same transaction.
    if (!claimed) {
        return alreadyVerified();
    }

    return {
        message: messages[MessageKey.AUTH_EMAIL_VERIFIED],
        messageKey: MessageKey.AUTH_EMAIL_VERIFIED,
    };
}

function alreadyVerified(): { message: string; messageKey: string } {
    return {
        message: messages[MessageKey.AUTH_EMAIL_ALREADY_VERIFIED],
        messageKey: MessageKey.AUTH_EMAIL_ALREADY_VERIFIED,
    };
}

/**
 * Emails a new verification link to an account that is not verified yet. Like forgot-password, it answers before
 * looking the email up, so neither the reply nor its timing shows whether the account exists or is verified.
 */
export function resendVerification(input: ResendVerificationInput): { message: string; messageKey: string } {
    runInBackground('Verification email', () => sendNewVerificationLink(input.email.toLowerCase()));

    return {
        message: messages[MessageKey.AUTH_VERIFICATION_EMAIL_SENT],
        messageKey: MessageKey.AUTH_VERIFICATION_EMAIL_SENT,
    };
}

/** Saves a new verification token and emails its link, if the email has an active, unverified account. Older links keep working until they expire. */
async function sendNewVerificationLink(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive || user.emailVerifiedAt) return;

    await maybePruneExpiredTokens();

    const verification = newEmailVerificationToken();

    await prisma.emailVerificationToken.create({
        data: {
            userId: user.id,
            tokenHash: verification.tokenHash,
            expiresAt: verification.expiresAt,
        },
    });

    await sendVerificationEmail(user, verification.rawToken);
}

export { getUserAuthProfile };
