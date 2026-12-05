import crypto from 'node:crypto';

import bcrypt from 'bcrypt';
import { afterAll, describe, expect, it } from 'vitest';

import { prisma } from '../../lib/prisma.js';
import { changePassword, deleteAccount } from './account.service.js';

/*
 * Runs against the real database (npm run test:integration). Two proofs: deleting an account leaves no row of that user
 * in any table, and another user's data is untouched; changing a password stores the new hash, bumps token_version by
 * one and spends the unused reset token (its notice goes through the configured MAIL_DRIVER). Every row is created here
 * with unique emails and removed at the end, so the suite can run on the dev database.
 */

const PASSWORD = 'integration-password';
const NEW_PASSWORD = 'integration-new-password';
const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];

async function createUserWithLibrary(label: string) {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: 'user' } });
    const user = await prisma.user.create({
        data: {
            email: `delete-account-${label}-${runId}@integration.test`,
            passwordHash: await bcrypt.hash(PASSWORD, 4),
            emailVerifiedAt: new Date(),
            userRoles: { create: { roleId: role.id } },
        },
    });
    createdUserIds.push(user.id);

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
    const category = await prisma.category.create({ data: { userId: user.id, name: 'Category', position: 0 } });
    const topic = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic', position: 0 } });
    const entity = await prisma.entity.create({
        data: {
            topicId: topic.id,
            title: 'Entity',
            position: 0,
            blocks: {
                create: [
                    { blockType: 'text', position: 0, contentJson: { type: 'doc', content: [] } },
                    {
                        blockType: 'list',
                        position: 1,
                        contentJson: {},
                        listRows: { create: [{ position: 0, leftValue: 'left', rightValue: 'right' }] },
                    },
                ],
            },
        },
    });

    await prisma.userDailyActivity.create({
        data: { userId: user.id, activityDate: new Date('2026-12-01T00:00:00.000Z'), revisedCount: 1 },
    });
    await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash: `reset-${user.id}`, expiresAt } });
    await prisma.emailVerificationToken.create({
        data: { userId: user.id, tokenHash: `verify-${user.id}`, expiresAt },
    });
    await prisma.emailChangeToken.create({
        data: {
            userId: user.id,
            tokenHash: `change-${user.id}`,
            newEmail: `new-${label}-${runId}@integration.test`,
            expiresAt,
        },
    });

    return { user, categoryId: category.id, topicId: topic.id, entityId: entity.id };
}

/** How many rows of the user's data each table still holds. */
async function countUserRows(ids: { userId: string; categoryId: string; topicId: string; entityId: string }) {
    const { userId, categoryId, topicId, entityId } = ids;

    return {
        users: await prisma.user.count({ where: { id: userId } }),
        userRoles: await prisma.userRole.count({ where: { userId } }),
        categories: await prisma.category.count({ where: { id: categoryId } }),
        topics: await prisma.topic.count({ where: { id: topicId } }),
        entities: await prisma.entity.count({ where: { id: entityId } }),
        entityBlocks: await prisma.entityBlock.count({ where: { entityId } }),
        listBlockRows: await prisma.listBlockRow.count({ where: { block: { entityId } } }),
        dailyActivity: await prisma.userDailyActivity.count({ where: { userId } }),
        passwordResetTokens: await prisma.passwordResetToken.count({ where: { userId } }),
        emailVerificationTokens: await prisma.emailVerificationToken.count({ where: { userId } }),
        emailChangeTokens: await prisma.emailChangeToken.count({ where: { userId } }),
    };
}

afterAll(async () => {
    // Removes whatever a failed run left behind, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('deleteAccount (database)', () => {
    it("removes every row of the user and leaves another user's data alone", async () => {
        const target = await createUserWithLibrary('target');
        const bystander = await createUserWithLibrary('bystander');
        const targetIds = { userId: target.user.id, ...target };
        const bystanderIds = { userId: bystander.user.id, ...bystander };

        // Every table really holds the target's data before the delete, so the zeros below mean something.
        const before = await countUserRows(targetIds);
        for (const count of Object.values(before)) {
            expect(count).toBeGreaterThan(0);
        }

        await deleteAccount(target.user.id, { currentPassword: PASSWORD, confirmEmail: target.user.email });

        const after = await countUserRows(targetIds);
        expect(after).toEqual(Object.fromEntries(Object.keys(after).map((table) => [table, 0])));

        // The bystander was built the same way, so it must still hold exactly what the target held before.
        expect(await countUserRows(bystanderIds)).toEqual(before);
    });
});

describe('changePassword (database)', () => {
    it('stores the new password, bumps token_version, and spends the unused reset link', async () => {
        const role = await prisma.role.findUniqueOrThrow({ where: { code: 'user' } });
        const user = await prisma.user.create({
            data: {
                email: `change-password-${runId}@integration.test`,
                passwordHash: await bcrypt.hash(PASSWORD, 4),
                emailVerifiedAt: new Date(),
                userRoles: { create: { roleId: role.id } },
            },
        });
        createdUserIds.push(user.id);
        await prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                tokenHash: `reset-change-${user.id}`,
                expiresAt: new Date(Date.now() + 60 * 60 * 1000),
            },
        });
        const before = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { tokenVersion: true } });

        const result = await changePassword(user.id, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });

        const after = await prisma.user.findUniqueOrThrow({
            where: { id: user.id },
            select: { passwordHash: true, tokenVersion: true },
        });
        expect(await bcrypt.compare(NEW_PASSWORD, after.passwordHash)).toBe(true);
        expect(after.tokenVersion).toBe(before.tokenVersion + 1);
        expect(result.tokenVersion).toBe(after.tokenVersion);

        const reset = await prisma.passwordResetToken.findUniqueOrThrow({
            where: { tokenHash: `reset-change-${user.id}` },
        });
        expect(reset.usedAt).not.toBeNull();
    });
});
