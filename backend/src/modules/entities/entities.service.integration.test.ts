import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import { saveEntitySchema } from '@remindme/contracts/entities';

import type { AuthUser } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { createEntity, updateEntity } from './entities.service.js';

/*
 * Runs against the real database (npm run test:integration). The "term first" switch (recallMode) is saved through the
 * service: a card created without it is in recall mode, false is stored on create, an update sets it, and an update that
 * leaves it out keeps the stored value. Every row is created here with unique emails and removed at the end, so the suite
 * can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];

async function createOwner() {
    const user = await prisma.user.create({
        data: {
            email: `entity-recall-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);

    const category = await prisma.category.create({ data: { userId: user.id, name: 'Category', position: 0 } });
    const topic = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic', position: 0 } });
    const auth: AuthUser = { id: user.id, roles: [], permissions: ['content:manage_own'] };

    return { auth, categoryId: category.id, topicId: topic.id };
}

async function storedRecallMode(entityId: string): Promise<boolean> {
    const entity = await prisma.entity.findUniqueOrThrow({ where: { id: entityId }, select: { recallMode: true } });
    return entity.recallMode;
}

afterAll(async () => {
    // Removes whatever this run created, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('recallMode on cards (database)', () => {
    it('is true when a card is created without it', async () => {
        const { auth, categoryId, topicId } = await createOwner();
        // Parsed the way the route parses a request body, so the contract default is what gets tested.
        const input = saveEntitySchema.parse({ title: 'Without the switch', blocks: [] });

        const card = await createEntity(auth, categoryId, topicId, input);

        expect(card.recallMode).toBe(true);
        expect(await storedRecallMode(card.id)).toBe(true);
    });

    it('is stored as false when a card is created with false', async () => {
        const { auth, categoryId, topicId } = await createOwner();

        const card = await createEntity(auth, categoryId, topicId, {
            title: 'Whole card',
            recallMode: false,
            blocks: [],
        });

        expect(card.recallMode).toBe(false);
        expect(await storedRecallMode(card.id)).toBe(false);
    });

    it('saves false when an update sets it', async () => {
        const { auth, categoryId, topicId } = await createOwner();
        const created = await createEntity(auth, categoryId, topicId, {
            title: 'Switch me',
            recallMode: true,
            blocks: [],
        });

        const updated = await updateEntity(auth, categoryId, topicId, created.id, { recallMode: false });

        expect(updated.recallMode).toBe(false);
        expect(await storedRecallMode(created.id)).toBe(false);
    });

    it('keeps the stored value when an update leaves it out', async () => {
        const { auth, categoryId, topicId } = await createOwner();
        const created = await createEntity(auth, categoryId, topicId, {
            title: 'Whole card',
            recallMode: false,
            blocks: [],
        });

        const updated = await updateEntity(auth, categoryId, topicId, created.id, { title: 'Renamed' });

        expect(updated.title).toBe('Renamed');
        expect(updated.recallMode).toBe(false);
        expect(await storedRecallMode(created.id)).toBe(false);
    });
});
