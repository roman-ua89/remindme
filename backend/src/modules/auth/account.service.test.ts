import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { updateProfileSchema } from '@remindme/contracts/auth';

import {
    cancelEmailChange,
    changePassword,
    confirmEmailChange,
    deleteAccount,
    requestEmailChange,
    resendEmailChange,
    updateProfile,
} from './account.service.js';
import { hashToken } from './tokens.js';

const mocks = vi.hoisted(() => ({
    findUser: vi.fn(),
    updateUser: vi.fn(),
    updateManyUsers: vi.fn(),
    countUsers: vi.fn(),
    deleteUser: vi.fn(),
    findMediaAssets: vi.fn(),
    deleteTopics: vi.fn(),
    deleteCategories: vi.fn(),
    deleteStoredFile: vi.fn(),
    findChangeToken: vi.fn(),
    findPendingChange: vi.fn(),
    createChangeToken: vi.fn(),
    updateManyChangeTokens: vi.fn(),
    updatePasswordResetTokens: vi.fn(),
    pruneChangeTokens: vi.fn(),
    pruneVerificationTokens: vi.fn(),
    prunePasswordResetTokens: vi.fn(),
    sendMail: vi.fn(),
    /** Tasks given to runInBackground; a test runs them when it wants to. */
    backgroundTasks: [] as Array<() => Promise<void>>,
}));

// account.service validates env, opens Prisma and sends mail on import; stub them so only the service logic runs.
vi.mock('../../config/env.js', () => ({
    env: { APP_URL: 'http://localhost:5173', JWT_SECRET: 'test-secret-at-least-16', JWT_EXPIRES_IN: '7d' },
}));
vi.mock('../../lib/prisma.js', () => {
    const client = {
        user: {
            findUnique: mocks.findUser,
            update: mocks.updateUser,
            updateMany: mocks.updateManyUsers,
            count: mocks.countUsers,
            delete: mocks.deleteUser,
        },
        mediaAsset: { findMany: mocks.findMediaAssets },
        topic: { deleteMany: mocks.deleteTopics },
        category: { deleteMany: mocks.deleteCategories },
        emailChangeToken: {
            findUnique: mocks.findChangeToken,
            findFirst: mocks.findPendingChange,
            create: mocks.createChangeToken,
            updateMany: mocks.updateManyChangeTokens,
            deleteMany: mocks.pruneChangeTokens,
        },
        // The token cleanup runs over all three tables, so their deletes are mocked too.
        emailVerificationToken: { deleteMany: mocks.pruneVerificationTokens },
        passwordResetToken: { deleteMany: mocks.prunePasswordResetTokens, updateMany: mocks.updatePasswordResetTokens },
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
vi.mock('../../lib/storage.js', () => ({
    storage: { delete: mocks.deleteStoredFile },
}));
vi.mock('../../lib/background.js', () => ({
    runInBackground: (_label: string, task: () => Promise<void>) => {
        mocks.backgroundTasks.push(task);
    },
}));

/** A verified account; `userRoles` and `emailChangeTokens` let the same row serve as the profile lookup. */
const KNOWN_USER = {
    id: '6f1c2b8e-0000-4000-8000-000000000001',
    email: 'known@example.com',
    displayName: null as string | null,
    passwordHash: bcrypt.hashSync('correct-password', 4),
    isActive: true,
    tokenVersion: 3,
    emailVerifiedAt: new Date('2026-11-01T00:00:00Z'),
    createdAt: new Date('2026-10-01T00:00:00Z'),
    language: 'uk',
    userRoles: [],
    emailChangeTokens: [],
};

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** An unused change request of KNOWN_USER, as findUnique returns it with its `user` included. */
function changeRow(overrides: Record<string, unknown> = {}) {
    return {
        id: 'change-1',
        userId: KNOWN_USER.id,
        tokenHash: 'stored-hash',
        newEmail: 'new@example.com',
        usedAt: null,
        expiresAt: new Date(Date.now() + DAY),
        user: { email: KNOWN_USER.email, isActive: true, language: KNOWN_USER.language },
        ...overrides,
    };
}

/** The raw token from a mail's text: the link ends in `?token=<raw>`. */
function tokenFromMail(text: string): string {
    const match = /token=([0-9a-f]{64})/.exec(text);
    if (!match) throw new Error('no token in the mail');
    return match[1];
}

afterEach(() => {
    vi.restoreAllMocks();
    for (const mock of Object.values(mocks)) {
        if (typeof mock === 'function') mock.mockReset();
    }
    mocks.backgroundTasks.length = 0;
});

describe('updateProfile', () => {
    it('stores an empty name as null, so removing the name stores null', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, displayName: null });

        const input = updateProfileSchema.parse({ displayName: '   ' });
        const user = await updateProfile(KNOWN_USER.id, input);

        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id },
            data: { displayName: null },
        });
        expect(user).toMatchObject({
            id: KNOWN_USER.id,
            displayName: null,
            createdAt: KNOWN_USER.createdAt.toISOString(),
        });
    });

    it('stores a trimmed name and returns it', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, displayName: 'Ada' });

        const user = await updateProfile(KNOWN_USER.id, updateProfileSchema.parse({ displayName: '  Ada  ' }));

        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id },
            data: { displayName: 'Ada' },
        });
        expect(user.displayName).toBe('Ada');
    });
});

describe('requestEmailChange', () => {
    it('rejects a wrong password with a field error on currentPassword, and creates no link', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            requestEmailChange(KNOWN_USER.id, { newEmail: 'new@example.com', currentPassword: 'wrong-password' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'currentPassword',
                    message: 'Current password is incorrect',
                    messageKey: 'auth.invalid_current_password',
                },
            ],
        });
        expect(mocks.createChangeToken).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
    });

    it('rejects the current address, compared without regard to case, with 409', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            requestEmailChange(KNOWN_USER.id, { newEmail: 'Known@Example.com', currentPassword: 'correct-password' }),
        ).rejects.toMatchObject({ statusCode: 409, messageKey: 'auth.email_unchanged' });
        expect(mocks.createChangeToken).not.toHaveBeenCalled();
    });

    it('rejects an address another account already uses, with 409', async () => {
        mocks.findUser.mockResolvedValueOnce(KNOWN_USER).mockResolvedValueOnce({ id: 'other-user' });

        await expect(
            requestEmailChange(KNOWN_USER.id, { newEmail: 'taken@example.com', currentPassword: 'correct-password' }),
        ).rejects.toMatchObject({ statusCode: 409, messageKey: 'auth.email_already_registered' });
        expect(mocks.createChangeToken).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
    });

    it('spends the older links, creates a new one, and queues the mail to the new address', async () => {
        mocks.findUser.mockResolvedValueOnce(KNOWN_USER).mockResolvedValueOnce(null);
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 1 });
        mocks.createChangeToken.mockResolvedValue({});

        const result = await requestEmailChange(KNOWN_USER.id, {
            newEmail: 'New@Example.com',
            currentPassword: 'correct-password',
        });

        expect(result).toEqual({
            message: 'Confirmation link sent to the new email address',
            messageKey: 'auth.email_change_sent',
        });
        expect(mocks.updateManyChangeTokens).toHaveBeenCalledWith({
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        const { data } = mocks.createChangeToken.mock.calls[0][0];
        expect(data).toMatchObject({ userId: KNOWN_USER.id, newEmail: 'new@example.com' });
        expect(data.expiresAt.getTime() - Date.now()).toBeGreaterThan(DAY - HOUR);
        expect(data.expiresAt.getTime() - Date.now()).toBeLessThanOrEqual(DAY);

        // The mail goes out after the response, to the new address, with a link whose token matches the stored hash.
        expect(mocks.sendMail).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
        await mocks.backgroundTasks[0]();
        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'new@example.com',
                text: expect.stringContaining('http://localhost:5173/auth/confirm-email-change?token='),
            }),
        );
        const [mail] = mocks.sendMail.mock.calls[0];
        expect(hashToken(tokenFromMail(mail.text))).toBe(data.tokenHash);
    });

    it('runs the expired token cleanup with the change link, after the response, on 1 in 100 new links', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0.001);
        mocks.findUser.mockResolvedValueOnce(KNOWN_USER).mockResolvedValueOnce(null);
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 0 });
        mocks.createChangeToken.mockResolvedValue({});

        await requestEmailChange(KNOWN_USER.id, { newEmail: 'new@example.com', currentPassword: 'correct-password' });
        expect(mocks.pruneChangeTokens).not.toHaveBeenCalled();

        await mocks.backgroundTasks[0]();
        const expired = { where: { expiresAt: { lt: expect.any(Date) } } };
        expect(mocks.pruneChangeTokens).toHaveBeenCalledWith(expired);
        expect(mocks.pruneVerificationTokens).toHaveBeenCalledWith(expired);
        expect(mocks.prunePasswordResetTokens).toHaveBeenCalledWith(expired);
        expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: 'new@example.com' }));
    });

    it('sends the link in English to an account whose language is English', async () => {
        mocks.findUser.mockResolvedValueOnce({ ...KNOWN_USER, language: 'en' }).mockResolvedValueOnce(null);
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 0 });
        mocks.createChangeToken.mockResolvedValue({});

        await requestEmailChange(KNOWN_USER.id, { newEmail: 'new@example.com', currentPassword: 'correct-password' });
        await mocks.backgroundTasks[0]();

        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'new@example.com',
                subject: 'Confirm your new RemindMe email address',
            }),
        );
    });
});

describe('resendEmailChange', () => {
    it('spends the older link and mails a new one to the address already pending', async () => {
        mocks.findPendingChange.mockResolvedValue({ newEmail: 'new@example.com', user: { language: 'uk' } });
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 1 });
        mocks.createChangeToken.mockResolvedValue({});

        const result = await resendEmailChange(KNOWN_USER.id);

        expect(result).toEqual({
            message: 'Confirmation link sent to the new email address',
            messageKey: 'auth.email_change_sent',
        });
        expect(mocks.findPendingChange).toHaveBeenCalledWith({
            where: { userId: KNOWN_USER.id, usedAt: null, expiresAt: { gt: expect.any(Date) } },
            orderBy: { createdAt: 'desc' },
            select: { newEmail: true, user: { select: { language: true } } },
        });
        expect(mocks.updateManyChangeTokens).toHaveBeenCalledWith({
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.createChangeToken.mock.calls[0][0].data).toMatchObject({ newEmail: 'new@example.com' });

        await mocks.backgroundTasks[0]();
        expect(mocks.sendMail).toHaveBeenCalledWith(expect.objectContaining({ to: 'new@example.com' }));
    });

    it('answers 404 and mails nothing when no change is pending', async () => {
        mocks.findPendingChange.mockResolvedValue(null);

        await expect(resendEmailChange(KNOWN_USER.id)).rejects.toMatchObject({ statusCode: 404 });
        expect(mocks.createChangeToken).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });
});

describe('cancelEmailChange', () => {
    it('marks every unused change link of the user as used', async () => {
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 2 });

        const result = await cancelEmailChange(KNOWN_USER.id);

        expect(mocks.updateManyChangeTokens).toHaveBeenCalledWith({
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(result).toEqual({ message: 'Email change cancelled', messageKey: 'auth.email_change_cancelled' });
    });
});

describe('confirmEmailChange', () => {
    const token = 'c'.repeat(64);

    it('switches the email, verifies it, bumps tokenVersion and notifies the old address', async () => {
        mocks.findChangeToken.mockResolvedValue(changeRow());
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 1 });
        mocks.updateUser.mockResolvedValue({ tokenVersion: 4 });

        const result = await confirmEmailChange({ token });

        expect(mocks.findChangeToken).toHaveBeenCalledWith({
            where: { tokenHash: hashToken(token) },
            include: { user: { select: { email: true, isActive: true, language: true } } },
        });
        expect(mocks.updateManyChangeTokens).toHaveBeenNthCalledWith(1, {
            where: { id: 'change-1', usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.updateManyChangeTokens).toHaveBeenNthCalledWith(2, {
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id },
            data: { email: 'new@example.com', emailVerifiedAt: expect.any(Date), tokenVersion: { increment: 1 } },
            select: { tokenVersion: true },
        });
        expect(result).toEqual({
            userId: KNOWN_USER.id,
            tokenVersion: 4,
            message: 'Email address changed',
            messageKey: 'auth.email_changed',
        });

        // The notice goes to the address that is being replaced.
        expect(mocks.sendMail).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
        await mocks.backgroundTasks[0]();
        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: KNOWN_USER.email,
                text: expect.stringContaining('змінено на new@example.com.'),
            }),
        );
    });

    it.each([
        ['unknown', null],
        ['used', changeRow({ usedAt: new Date() })],
        ['expired', changeRow({ expiresAt: new Date(Date.now() - 1) })],
        ['of an inactive account', changeRow({ user: { email: KNOWN_USER.email, isActive: false } })],
    ])('rejects a link that is %s', async (_case, row) => {
        mocks.findChangeToken.mockResolvedValue(row);

        await expect(confirmEmailChange({ token })).rejects.toMatchObject({
            statusCode: 400,
            messageKey: 'auth.invalid_email_change_token',
        });
        expect(mocks.updateManyChangeTokens).not.toHaveBeenCalled();
        expect(mocks.updateUser).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('rejects a link that a concurrent request claimed first, and changes nothing', async () => {
        mocks.findChangeToken.mockResolvedValue(changeRow());
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 0 });

        await expect(confirmEmailChange({ token })).rejects.toMatchObject({
            statusCode: 400,
            messageKey: 'auth.invalid_email_change_token',
        });
        expect(mocks.updateManyChangeTokens).toHaveBeenCalledOnce();
        expect(mocks.updateUser).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('maps a unique-index clash on the new address to 409, and sends no notice', async () => {
        mocks.findChangeToken.mockResolvedValue(changeRow());
        mocks.updateManyChangeTokens.mockResolvedValue({ count: 1 });
        mocks.updateUser.mockRejectedValue(
            new Prisma.PrismaClientKnownRequestError('Unique constraint failed on the fields: (`email`)', {
                code: 'P2002',
                clientVersion: 'test',
            }),
        );

        await expect(confirmEmailChange({ token })).rejects.toMatchObject({
            statusCode: 409,
            messageKey: 'auth.email_already_registered',
        });
        expect(mocks.backgroundTasks).toHaveLength(0);
    });
});

describe('changePassword', () => {
    const input = { currentPassword: 'correct-password', newPassword: 'brand-new-password' };

    it('rejects a wrong current password with a field error on currentPassword, and writes nothing', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            changePassword(KNOWN_USER.id, { ...input, currentPassword: 'wrong-password' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'currentPassword',
                    message: 'Current password is incorrect',
                    messageKey: 'auth.invalid_current_password',
                },
            ],
        });
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
        expect(mocks.updatePasswordResetTokens).not.toHaveBeenCalled();
        expect(mocks.sendMail).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('rejects a new password equal to the current one with a field error on newPassword, and writes nothing', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            changePassword(KNOWN_USER.id, { currentPassword: 'correct-password', newPassword: 'correct-password' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'newPassword',
                    message: 'New password must be different from the current one',
                    messageKey: 'auth.password_unchanged',
                },
            ],
        });
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
        expect(mocks.updatePasswordResetTokens).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('checks the current password first, so a wrong current password is reported even when both passwords match', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            changePassword(KNOWN_USER.id, { currentPassword: 'wrong-password', newPassword: 'wrong-password' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [{ field: 'currentPassword' }],
        });
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
    });

    it('rejects an inactive account with 401, and writes nothing', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, isActive: false });

        await expect(changePassword(KNOWN_USER.id, input)).rejects.toMatchObject({ statusCode: 401 });
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
    });

    it('stores a hash of the new password, bumps tokenVersion, and spends the unused reset links', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        mocks.updateManyUsers.mockResolvedValue({ count: 1 });
        mocks.updatePasswordResetTokens.mockResolvedValue({ count: 1 });

        await changePassword(KNOWN_USER.id, input);

        expect(mocks.updateManyUsers).toHaveBeenCalledWith({
            where: { id: KNOWN_USER.id, tokenVersion: KNOWN_USER.tokenVersion },
            data: { passwordHash: expect.any(String), tokenVersion: { increment: 1 } },
        });
        const { passwordHash } = mocks.updateManyUsers.mock.calls[0][0].data;
        expect(await bcrypt.compare('brand-new-password', passwordHash)).toBe(true);
        expect(await bcrypt.compare('correct-password', passwordHash)).toBe(false);

        expect(mocks.updatePasswordResetTokens).toHaveBeenCalledWith({
            where: { userId: KNOWN_USER.id, usedAt: null },
            data: { usedAt: expect.any(Date) },
        });
    });

    it('fails with 401 and spends no reset link when tokenVersion moved since it was read', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        // A parallel change bumped tokenVersion, so the guarded update matches no row.
        mocks.updateManyUsers.mockResolvedValue({ count: 0 });

        await expect(changePassword(KNOWN_USER.id, input)).rejects.toMatchObject({ statusCode: 401 });
        expect(mocks.updatePasswordResetTokens).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });

    it('returns the new tokenVersion with the confirmation message', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        mocks.updateManyUsers.mockResolvedValue({ count: 1 });
        mocks.updatePasswordResetTokens.mockResolvedValue({ count: 0 });

        const result = await changePassword(KNOWN_USER.id, input);

        expect(result).toEqual({
            tokenVersion: 4,
            message: 'Password changed. Other devices were signed out.',
            messageKey: 'auth.password_changed',
        });
    });

    it('queues the notice to the account address after the response', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        mocks.updateManyUsers.mockResolvedValue({ count: 1 });
        mocks.updatePasswordResetTokens.mockResolvedValue({ count: 0 });

        await changePassword(KNOWN_USER.id, input);

        expect(mocks.sendMail).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
        await mocks.backgroundTasks[0]();
        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: KNOWN_USER.email,
                subject: 'Пароль RemindMe змінено',
            }),
        );
    });

    it('writes the notice in English when the account language is English', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, language: 'en' });
        mocks.updateManyUsers.mockResolvedValue({ count: 1 });
        mocks.updatePasswordResetTokens.mockResolvedValue({ count: 0 });

        await changePassword(KNOWN_USER.id, input);
        await mocks.backgroundTasks[0]();

        expect(mocks.sendMail).toHaveBeenCalledWith(
            expect.objectContaining({
                to: KNOWN_USER.email,
                subject: 'Your RemindMe password was changed',
            }),
        );
    });

    it('rejects a common new password with a 422 field error on newPassword, before hashing, and writes nothing', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        const hash = vi.spyOn(bcrypt, 'hash');

        await expect(
            changePassword(KNOWN_USER.id, { currentPassword: 'correct-password', newPassword: 'PASSWORD' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [
                {
                    field: 'newPassword',
                    message: 'This password is too common. Choose a different one.',
                    messageKey: 'auth.password_common',
                },
            ],
        });
        expect(hash).not.toHaveBeenCalled();
        expect(mocks.updateManyUsers).not.toHaveBeenCalled();
        expect(mocks.updatePasswordResetTokens).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(0);
    });
});

describe('deleteAccount', () => {
    const input = { currentPassword: 'correct-password', confirmEmail: 'Known@Example.com' };
    const adminRoles = [{ role: { code: 'admin' } }];

    it('rejects a wrong password with a currentPassword field error and deletes nothing', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(deleteAccount(KNOWN_USER.id, { ...input, currentPassword: 'wrong' })).rejects.toMatchObject({
            statusCode: 422,
            errors: [{ field: 'currentPassword' }],
        });
        expect(mocks.deleteUser).not.toHaveBeenCalled();
    });

    it('rejects an email that does not match the account with a confirmEmail field error', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);

        await expect(
            deleteAccount(KNOWN_USER.id, { ...input, confirmEmail: 'other@example.com' }),
        ).rejects.toMatchObject({
            statusCode: 422,
            errors: [{ field: 'confirmEmail' }],
        });
        expect(mocks.deleteUser).not.toHaveBeenCalled();
    });

    it('rejects an inactive account', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, isActive: false });

        await expect(deleteAccount(KNOWN_USER.id, input)).rejects.toMatchObject({ statusCode: 401 });
    });

    it('refuses to delete the last active admin', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, userRoles: adminRoles });
        mocks.countUsers.mockResolvedValue(0);

        await expect(deleteAccount(KNOWN_USER.id, input)).rejects.toMatchObject({
            statusCode: 409,
            messageKey: 'auth.last_admin',
        });
        expect(mocks.deleteUser).not.toHaveBeenCalled();
    });

    it('lets an admin delete their account when another active admin exists', async () => {
        mocks.findUser.mockResolvedValue({ ...KNOWN_USER, userRoles: adminRoles });
        mocks.countUsers.mockResolvedValue(1);
        mocks.findMediaAssets.mockResolvedValue([]);

        await deleteAccount(KNOWN_USER.id, input);

        expect(mocks.countUsers).toHaveBeenCalledWith({
            where: {
                id: { not: KNOWN_USER.id },
                isActive: true,
                userRoles: { some: { role: { code: 'admin' } } },
            },
        });
        expect(mocks.deleteUser).toHaveBeenCalledWith({ where: { id: KNOWN_USER.id } });
    });

    it('deletes topics, then categories, then the user, and removes the stored files after the response', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        mocks.findMediaAssets.mockResolvedValue([{ storageKey: 'a.png' }, { storageKey: 'b.png' }]);
        mocks.deleteStoredFile.mockResolvedValue(undefined);

        const result = await deleteAccount(KNOWN_USER.id, input);

        expect(result).toEqual({ message: 'Your account has been deleted', messageKey: 'auth.account_deleted' });
        expect(mocks.countUsers).not.toHaveBeenCalled();
        expect(mocks.deleteTopics).toHaveBeenCalledWith({ where: { category: { userId: KNOWN_USER.id } } });
        expect(mocks.deleteCategories).toHaveBeenCalledWith({ where: { userId: KNOWN_USER.id } });
        expect(mocks.deleteUser).toHaveBeenCalledWith({ where: { id: KNOWN_USER.id } });

        // Topics block their category's delete (RESTRICT), so they must go first. The batch transaction runs its queries
        // in array order, which is the order they are built in.
        const topicsOrder = mocks.deleteTopics.mock.invocationCallOrder[0];
        const categoriesOrder = mocks.deleteCategories.mock.invocationCallOrder[0];
        const userOrder = mocks.deleteUser.mock.invocationCallOrder[0];
        expect(topicsOrder).toBeLessThan(categoriesOrder);
        expect(categoriesOrder).toBeLessThan(userOrder);

        expect(mocks.deleteStoredFile).not.toHaveBeenCalled();
        expect(mocks.backgroundTasks).toHaveLength(1);
        await mocks.backgroundTasks[0]();
        expect(mocks.deleteStoredFile).toHaveBeenCalledWith('a.png');
        expect(mocks.deleteStoredFile).toHaveBeenCalledWith('b.png');
    });

    it('starts no cleanup when the user stored no files', async () => {
        mocks.findUser.mockResolvedValue(KNOWN_USER);
        mocks.findMediaAssets.mockResolvedValue([]);

        await deleteAccount(KNOWN_USER.id, input);

        expect(mocks.backgroundTasks).toHaveLength(0);
    });
});
