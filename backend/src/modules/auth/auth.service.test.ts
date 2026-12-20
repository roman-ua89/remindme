import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyToken } from '../../lib/jwt.js';
import {
    forgotPassword,
    login,
    logoutEverywhere,
    register,
    resendVerification,
    resetPassword,
    updateSettings,
    verifyEmail,
} from './auth.service.js';

const mocks = vi.hoisted(() => ({
    findUser: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    updateManyUsers: vi.fn(),
    findRole: vi.fn(),
    createResetToken: vi.fn(),
    findResetToken: vi.fn(),
    updateManyResetTokens: vi.fn(),
    deleteManyResetTokens: vi.fn(),
    findVerificationToken: vi.fn(),
    createVerificationToken: vi.fn(),
    updateManyVerificationTokens: vi.fn(),
    deleteManyVerificationTokens: vi.fn(),
    deleteManyChangeTokens: vi.fn(),
    sendMail: vi.fn(),
    /** Tasks given to runInBackground; a test runs them when it wants to. */
    backgroundTasks: [] as Array<() => Promise<void>>,
}));

// auth.service validates env, opens Prisma and sends mail on import; stub them so only the service logic runs.
vi.mock('../../config/env.js', () => ({
    env: { APP_URL: 'http://localhost:5173', JWT_SECRET: 'test-secret-at-least-16', JWT_EXPIRES_IN: '7d' },
}));
vi.mock('../../lib/prisma.js', () => {
    const client = {
        user: {
            findUnique: mocks.findUser,
            create: mocks.createUser,
            update: mocks.updateUser,
            updateMany: mocks.updateManyUsers,
        },
        role: { findUnique: mocks.findRole },
        passwordResetToken: {
            create: mocks.createResetToken,
            findUnique: mocks.findResetToken,
            updateMany: mocks.updateManyResetTokens,
            deleteMany: mocks.deleteManyResetTokens,
        },
        emailVerificationToken: {
            findUnique: mocks.findVerificationToken,
            create: mocks.createVerificationToken,
            updateMany: mocks.updateManyVerificationTokens,
            deleteMany: mocks.deleteManyVerificationTokens,
        },
        emailChangeToken: { deleteMany: mocks.deleteManyChangeTokens },
        // An array runs its queries; a callback gets the client itself as `tx`.
        $transaction: (arg: unknown): Promise<unknown> =>
            typeof arg === 'function' ? arg(client) : Promise.all(arg as Array<Promise<unknown>>),
    };
    return { prisma: client };
});
vi.mock('../../lib/mailer.js', () => ({
    sendMail: mocks.sendMail,
    buildAppLink: (baseUrl: string, path: string, token: string) => `${baseUrl}${path}?token=${token}`,
    buildAppAssetUrl: (baseUrl: string, path: string) => `${baseUrl}${path}`,
}));
vi.mock('../../lib/background.js', () => ({
    runInBackground: (_label: string, task: () => Promise<void>) => {
        mocks.backgroundTasks.push(task);
    },
}));

/** A verified account; `userRoles` lets the same row serve as the profile lookup that starts a session. */
const KNOWN_USER = {
    id: '6f1c2b8e-0000-4000-8000-000000000001',
    email: 'known@example.com',
    displayName: null,
    passwordHash: bcrypt.hashSync('correct-password', 4),
    isActive: true,
    tokenVersion: 3,
    emailVerifiedAt: new Date('2026-11-01T00:00:00Z'),
    createdAt: new Date('2026-10-01T00:00:00Z'),
    language: 'uk',
    userRoles: [],
    emailChangeTokens: [],
};

const UNVERIFIED_USER = { ...KNOWN_USER, emailVerifiedAt: null };

const HOUR = 60 * 60 * 1000;

/** An unused verification token of KNOWN_USER, as findUnique returns it with its `user` included. */
function verificationTokenRow(overrides: Record<string, unknown> = {}) {
    return {
        id: 'token-1',
        userId: KNOWN_USER.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + HOUR),
        user: { isActive: true, emailVerifiedAt: null },
        ...overrides,
    };
}

/** An unused reset token of KNOWN_USER, as findUnique returns it with its `user` included. */
function resetTokenRow(overrides: Record<string, unknown> = {}) {
    return {
        id: 'reset-1',
        userId: KNOWN_USER.id,
        usedAt: null,
        expiresAt: new Date(Date.now() + HOUR),
        user: { isActive: true },
        ...overrides,
    };
}

beforeEach(() => {
    // Keeps the 1-in-100 token prune out of tests that don't ask for it.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
});

afterEach(() => {
    vi.restoreAllMocks();
    for (const mock of Object.values(mocks)) {
        if (typeof mock === 'function') mock.mockReset();
    }
    mocks.backgroundTasks.length = 0;
});

describe('register', () => {
    it('creates the account and answers without waiting for the email, and starts no session', async () => {
        mocks.findUser.mockResolvedValue(null);
        mocks.findRole.mockResolvedValue({ id: 'role-user' });
        mocks.createUser.mockResolvedValue({ ...UNVERIFIED_USER, email: 'new@example.com' });

        const result = await register({ email: 'New@Example.com', password: 'new-password' });

        expect(result).toEqual({
            message: 'Account created. Open the link we emailed you to verify your email, then sign in.',
            messageKey: 'auth.registered',
        });
        expect(result).not.toHaveProperty('token');
        expect(mocks.sendMail).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
    });

    it('then emails the verification link in Ukrainian, the default account language', async () => {
        mocks.findUser.mockResolvedValue(null);
        mocks.findRole.mockResolvedValue({ id: 'role-user' });
        mocks.createUser.mockResolvedValue({ ...UNVERIFIED_USER, email: 'new@example.com' });

        await register({ email: 'New@Example.com', password: 'new-password' });
        await mocks.backgroundTasks[0]();

        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'new@example.com',
                subject: 'Підтвердьте електронну пошту для RemindMe',
                text: expect.stringContaining('http://localhost:5173/auth/verify-email?token='),
            }),
        );
    });

    it('then emails the verification link in English when the account was created in English', async () => {
        mocks.findUser.mockResolvedValue(null);
        mocks.findRole.mockResolvedValue({ id: 'role-user' });
        mocks.createUser.mockResolvedValue({ ...UNVERIFIED_USER, email: 'new@example.com', language: 'en' });

        await register({ email: 'New@Example.com', password: 'new-password', language: 'en' });
        await mocks.backgroundTasks[0]();

        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'new@example.com',
                subject: 'Verify your email for RemindMe',
                text: expect.stringContaining('http://localhost:5173/auth/verify-email?token='),
            }),
        );
    });

    it('answers 409, not 500, when a sign-up with the same email at the same moment wins the unique index', async () => {
        mocks.findUser.mockResolvedValue(null);
        mocks.findRole.mockResolvedValue({ id: 'role-user' });
        mocks.createUser.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`email`)', {
                code: 'P2002',
                clientVersion: 'test',
            }),
        );

        await expect(register({ email: 'new@example.com', password: 'new-password' })).rejects.toMatchObject({
            statusCode: 409,
            messageKey: 'auth.email_already_registered',
        });
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('saves the language chosen at sign-up, and Ukrainian when none is sent', async () => {
        mocks.findUser.mockResolvedValue(null);
        mocks.findRole.mockResolvedValue({ id: 'role-user' });
        mocks.createUser.mockResolvedValue({ ...UNVERIFIED_USER, email: 'new@example.com' });

        await register({ email: 'new@example.com', password: 'new-password', language: 'en' });
        await register({ email: 'new@example.com', password: 'new-password' });

        expect(mocks.createUser.mock.calls[0][0].data.language).toBe('en');
        expect(mocks.createUser.mock.calls[1][0].data.language).toBe('uk');
    });

    it('rejects a common password with a 422 field error on password, before any lookup, hash or write', async () => {
        const hash = vi.spyOn(bcrypt, 'hash');

        await expect(register({ email: 'new@example.com', password: 'Password' })).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'password',
                    message: 'This password is too common. Choose a different one.',
                    messageKey: 'auth.password_common',
                },
            ],
        });
        expect(mocks.findUser).not.toHaveBeenCalled();
        expect(hash).not.toHaveBeenCalled();
        expect(mocks.createUser).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });
});

describe('login', () => {
    it('runs a cost-12 bcrypt compare for an unknown email before answering 401', async () => {
        mocks.findUser.mockResolvedValue(null);
        const compare = vi.spyOn(bcrypt, 'compare');

        await expect(login({ email: 'nobody@example.com', password: 'anything' })).rejects.toMatchObject({
            statusCode: 401,
            messageKey: 'auth.invalid_credentials',
        });

        expect(compare).toHaveBeenCalledOnce();
        const hash = compare.mock.calls[0][1] as string;
        expect(bcrypt.getRounds(hash)).toBe(12);
    });

    it('runs the compare for an inactive account too, and rejects even the right password', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, isActive: false });
        const compare = vi.spyOn(bcrypt, 'compare');

        await expect(login({ email: KNOWN_USER.email, password: 'correct-password' })).rejects.toMatchObject({
            statusCode: 401,
        });
        expect(compare).toHaveBeenCalledWith('correct-password', KNOWN_USER.passwordHash);
    });

    it('rejects an unverified account with the right password, with the same answer as a wrong one', async () => {
        mocks.findUser.mockResolvedValue(UNVERIFIED_USER);

        await expect(login({ email: KNOWN_USER.email, password: 'correct-password' })).rejects.toMatchObject({
            statusCode: 401,
            messageKey: 'auth.invalid_credentials',
        });
    });

    it('signs a verified account in with its current tokenVersion', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        const { user, token } = await login({ email: KNOWN_USER.email, password: 'correct-password' });

        expect(user).toMatchObject({ id: KNOWN_USER.id, emailVerified: true });
        expect(verifyToken(token)).toMatchObject({ sub: KNOWN_USER.id, ver: KNOWN_USER.tokenVersion });
    });
});

describe('verifyEmail', () => {
    it('verifies the email and spends every unused link of the user, but starts no session', async () => {
        mocks.findVerificationToken.mockResolvedValue(verificationTokenRow());
        mocks.updateManyVerificationTokens.mockResolvedValue({ count: 1 });

        const result = await verifyEmail({ token: 'a'.repeat(64) });

        expect(mocks.updateManyVerificationTokens).toHaveBeenNthCalledWith(1, {
            where: { id: 'token-1', usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.updateManyVerificationTokens).toHaveBeenNthCalledWith(2, {
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.updateManyUsers).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id, emailVerifiedAt: null },
            data: { emailVerifiedAt: expect.any(Date) },
        });
        // Only a message: no user and no JWT, so the user has to sign in with their password.
        expect(result).toEqual({
            message: 'Email verified. Sign in to continue.',
            messageKey: 'auth.email_verified',
        });
        expect(mocks.findUser).not.toHaveBeenCalled();
    });

    it.each([
        ['unknown', null],
        ['used, of an unverified account', verificationTokenRow({ usedAt: new Date() })],
        ['expired, of an unverified account', verificationTokenRow({ expiresAt: new Date(Date.now() - 1) })],
        ['of an inactive account', verificationTokenRow({ user: { isActive: false, emailVerifiedAt: new Date() } })],
    ])('rejects a link that is %s', async (_case, row) => {
        mocks.findVerificationToken.mockResolvedValue(row);

        await expect(verifyEmail({ token: 'a'.repeat(64) })).rejects.toMatchObject({
            statusCode: 400,
            messageKey: 'auth.invalid_verification_token',
        });
        expect(mocks.updateManyVerificationTokens).not.toHaveBeenCalled();
    });

    it.each([
        ['opened again', { usedAt: new Date() }],
        ['expired', { expiresAt: new Date(Date.now() - 1) }],
        ['unused', {}],
    ])('answers "already verified" for a link that is %s, once the account is verified', async (_case, overrides) => {
        mocks.findVerificationToken.mockResolvedValue(
            verificationTokenRow({ ...overrides, user: { isActive: true, emailVerifiedAt: new Date() } }),
        );

        await expect(verifyEmail({ token: 'a'.repeat(64) })).resolves.toEqual({
            message: 'Email already verified. Sign in to continue.',
            messageKey: 'auth.email_already_verified',
        });
        expect(mocks.updateManyVerificationTokens).not.toHaveBeenCalled();
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
    });

    it('answers "already verified" when a concurrent request claimed the link first, since it verified the account', async () => {
        mocks.findVerificationToken.mockResolvedValue(verificationTokenRow());
        mocks.updateManyVerificationTokens.mockResolvedValue({ count: 0 });

        await expect(verifyEmail({ token: 'a'.repeat(64) })).resolves.toMatchObject({
            messageKey: 'auth.email_already_verified',
        });
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
        expect(mocks.findUser).not.toHaveBeenCalled();
    });
});

describe('resendVerification', () => {
    it('answers before looking the email up', () => {
        const result = resendVerification({ email: 'Known@Example.com' });

        expect(result).toEqual({
            message: 'If the email is waiting for verification, a new link has been sent',
            messageKey: 'auth.verification_email_sent',
        });
        expect(mocks.findUser).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
    });

    it('then saves a token and emails a new link to an unverified account', async () => {
        mocks.findUser.mockResolvedValue(UNVERIFIED_USER);

        resendVerification({ email: 'Known@Example.com' });
        await mocks.backgroundTasks[0]();

        expect(mocks.findUser).toHaveBeenCalledWith({ where: { email: 'known@example.com' } });
        expect(mocks.createVerificationToken).toHaveBeenCalledWith({
            data: expect.objectContaining({
                userId: KNOWN_USER.id,
                tokenHash: expect.stringMatching(/^[0-9a-f]{64}$/),
            }),
        });
        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: KNOWN_USER.email,
                text: expect.stringContaining('http://localhost:5173/auth/verify-email?token='),
            }),
        );
    });

    it.each([
        ['an unknown email', null],
        ['a verified account', KNOWN_USER],
    ])('then sends nothing for %s', async (_case, user) => {
        mocks.findUser.mockResolvedValue(user);

        resendVerification({ email: 'Known@Example.com' });
        await mocks.backgroundTasks[0]();

        expect(mocks.createVerificationToken).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
    });
});

describe('resetPassword', () => {
    it('claims the link, spends the other links, sets the password and ends every session', async () => {
        mocks.findResetToken.mockResolvedValue(resetTokenRow());
        mocks.updateManyResetTokens.mockResolvedValue({ count: 1 });

        const result = await resetPassword({ token: 'b'.repeat(64), password: 'new-password' });

        expect(mocks.updateManyResetTokens).toHaveBeenNthCalledWith(1, {
            where: { id: 'reset-1', usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.updateManyResetTokens).toHaveBeenNthCalledWith(2, {
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        const { data } = mocks.updateUser.mock.calls[0][0];
        expect(data.tokenVersion).toEqual({ increment: 1 });
        expect(await bcrypt.compare('new-password', data.passwordHash)).toBe(true);
        expect(result).toEqual({ message: 'Password has been reset', messageKey: 'auth.password_reset' });
    });

    it('also verifies an unverified email, since the reset link proves the inbox is theirs', async () => {
        mocks.findResetToken.mockResolvedValue(resetTokenRow());
        mocks.updateManyResetTokens.mockResolvedValue({ count: 1 });

        await resetPassword({ token: 'b'.repeat(64), password: 'new-password' });

        expect(mocks.updateManyUsers).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id, emailVerifiedAt: null },
            data: { emailVerifiedAt: expect.any(Date) },
        });
    });

    it.each([
        ['unknown', null],
        ['used', resetTokenRow({ usedAt: new Date() })],
        ['expired', resetTokenRow({ expiresAt: new Date(Date.now() - 1) })],
        ['of an inactive account', resetTokenRow({ user: { isActive: false } })],
    ])('rejects a link that is %s', async (_case, row) => {
        mocks.findResetToken.mockResolvedValue(row);

        await expect(resetPassword({ token: 'b'.repeat(64), password: 'new-password' })).rejects.toMatchObject({
            statusCode: 400,
            messageKey: 'auth.invalid_reset_token',
        });
        expect(mocks.updateManyResetTokens).not.toHaveBeenCalled();
        expect(mocks.updateUser).not.toHaveBeenCalled();
    });

    it('rejects a link that a concurrent request claimed first, and saves no password', async () => {
        mocks.findResetToken.mockResolvedValue(resetTokenRow());
        mocks.updateManyResetTokens.mockResolvedValue({ count: 0 });

        await expect(resetPassword({ token: 'b'.repeat(64), password: 'new-password' })).rejects.toMatchObject({
            statusCode: 400,
            messageKey: 'auth.invalid_reset_token',
        });
        expect(mocks.updateManyResetTokens).toHaveBeenCalledOnce();
        expect(mocks.updateUser).not.toHaveBeenCalled();
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
    });

    it('rejects a common password with a 422 field error before the link is looked up, so the link stays unused', async () => {
        const hash = vi.spyOn(bcrypt, 'hash');

        await expect(resetPassword({ token: 'b'.repeat(64), password: 'password' })).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'password',
                    message: 'This password is too common. Choose a different one.',
                    messageKey: 'auth.password_common',
                },
            ],
        });
        expect(mocks.findResetToken).not.toHaveBeenCalled();
        expect(hash).not.toHaveBeenCalled();
        expect(mocks.updateManyResetTokens).not.toHaveBeenCalled();
        expect(mocks.updateUser).not.toHaveBeenCalled();
    });
});

describe('forgotPassword', () => {
    it('answers before looking the email up', async () => {
        const result = await forgotPassword({ email: 'Known@Example.com' });

        expect(result).toEqual({
            message: 'If the email exists, a reset link has been sent',
            messageKey: 'auth.reset_email_sent',
        });
        expect(mocks.findUser).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
    });

    it('then saves a token and emails the link for a known account', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await forgotPassword({ email: 'Known@Example.com' });
        await mocks.backgroundTasks[0]();

        expect(mocks.findUser).toHaveBeenCalledWith({ where: { email: 'known@example.com' } });
        expect(mocks.createResetToken).toHaveBeenCalledWith({
            data: expect.objectContaining({
                userId: KNOWN_USER.id,
                tokenHash: expect.stringMatching(/^[0-9a-f]{64}$/),
            }),
        });
        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: KNOWN_USER.email,
                text: expect.stringContaining('http://localhost:5173/auth/reset-password?token='),
            }),
        );
    });

    it.each([
        ['an unknown email', null],
        ['a deactivated account', { ...KNOWN_USER, isActive: false }],
    ])('then does nothing for %s', async (_case, user) => {
        mocks.findUser.mockResolvedValue(user);

        await forgotPassword({ email: 'nobody@example.com' });
        await mocks.backgroundTasks[0]();

        expect(mocks.createResetToken).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
    });
});

describe('expired token cleanup', () => {
    it('deletes expired tokens of all three kinds on 1 in 100 new tokens', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.001);
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await forgotPassword({ email: KNOWN_USER.email });
        await mocks.backgroundTasks[0]();

        const expired = { where: { expiresAt: { lt: expect.any(Date) } } };
        expect(mocks.deleteManyVerificationTokens).toHaveBeenCalledWith(expired);
        expect(mocks.deleteManyResetTokens).toHaveBeenCalledWith(expired);
        expect(mocks.deleteManyChangeTokens).toHaveBeenCalledWith(expired);
        expect(mocks.sendMail).toHaveBeenCalled();
    });

    it('deletes nothing on the other 99', async () => {
        mocks.findUser.mockResolvedValue(UNVERIFIED_USER);

        resendVerification({ email: KNOWN_USER.email });
        await mocks.backgroundTasks[0]();

        expect(mocks.deleteManyVerificationTokens).not.toHaveBeenCalled();
        expect(mocks.deleteManyResetTokens).not.toHaveBeenCalled();
        expect(mocks.deleteManyChangeTokens).not.toHaveBeenCalled();
    });

    it('still sends the email when the cleanup fails', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.001);
        vi.spyOn(console, 'error').mockImplementation(() => {});
        mocks.deleteManyVerificationTokens.mockRejectedValue(new Error('db down'));
        mocks.findUser.mockResolvedValue(UNVERIFIED_USER);

        resendVerification({ email: KNOWN_USER.email });
        await mocks.backgroundTasks[0]();

        expect(mocks.sendMail).toHaveBeenCalled();
    });
});

describe('updateSettings', () => {
    it('saves only the language and returns the profile with it, so no session is ended', async () => {
        mocks.updateUser.mockResolvedValue({ ...KNOWN_USER, language: 'en' });
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, language: 'en' });

        const result = await updateSettings(KNOWN_USER.id, { language: 'en' });

        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id },
            data: { language: 'en' },
        });
        expect(result.settings).toEqual({ language: 'en' });
    });
});

describe('logoutEverywhere', () => {
    it('bumps tokenVersion, so every JWT issued before is rejected', async () => {
        mocks.updateUser.mockResolvedValue({ ...KNOWN_USER, tokenVersion: 1 });

        const result = await logoutEverywhere(KNOWN_USER.id);

        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id },
            data: { tokenVersion: { increment: 1 } },
        });
        expect(result).toEqual({ message: 'Logged out on all devices', messageKey: 'auth.logged_out_everywhere' });
    });
});
