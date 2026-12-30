import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import type { PlayerBatchRequest } from '@remindme/contracts/player';

import type { AuthUser } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { createEntity, setEntityVisibility } from '../entities/entities.service.js';
import { getPlayerBatch } from './player.service.js';

/*
 * Runs against the real database (npm run test:integration). The "all" scope is every included card of the signed-in user:
 * a hidden card, another user's card (even for a caller with content:manage_any) and an excluded id stay out. Every row is
 * created here with unique emails and removed at the end, so the suite can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];

async function createUser(permissions: string[] = ['content:manage_own']): Promise<AuthUser> {
    const user = await prisma.user.create({
        data: {
            email: `player-all-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);

    return { id: user.id, roles: [], permissions };
}

async function createCategoryWithTopic(userId: string, name: string, position: number) {
    const category = await prisma.category.create({ data: { userId, name, position } });
    const topic = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic', position: 0 } });

    return { categoryId: category.id, topicId: topic.id };
}

async function createCard(auth: AuthUser, categoryId: string, topicId: string, title: string): Promise<string> {
    const card = await createEntity(auth, categoryId, topicId, { title, recallMode: true, blocks: [] });

    return card.id;
}

function allScope(excludeEntityIds: string[] = []): PlayerBatchRequest {
    return { scope: { type: 'all' }, excludeEntityIds, limit: 10 };
}

/** The ids of the "all" batch, sorted, so the order of the random pick does not matter. */
async function allBatchIds(auth: AuthUser, excludeEntityIds?: string[]): Promise<string[]> {
    const batch = await getPlayerBatch(auth, allScope(excludeEntityIds));

    return batch.items.map((item) => item.id).sort();
}

afterAll(async () => {
    // Removes whatever this run created, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('player batch, all scope (database)', () => {
    it('returns the included cards of every category of the user', async () => {
        const auth = await createUser();
        const history = await createCategoryWithTopic(auth.id, 'History', 0);
        const biology = await createCategoryWithTopic(auth.id, 'Biology', 1);
        const act = await createCard(auth, history.categoryId, history.topicId, 'Act');
        const photosynthesis = await createCard(auth, biology.categoryId, biology.topicId, 'Photosynthesis');

        expect(await allBatchIds(auth)).toEqual([act, photosynthesis].sort());
    });

    it('leaves out a hidden card', async () => {
        const auth = await createUser();
        const { categoryId, topicId } = await createCategoryWithTopic(auth.id, 'History', 0);
        const shown = await createCard(auth, categoryId, topicId, 'Shown');
        const hidden = await createCard(auth, categoryId, topicId, 'Hidden');
        await setEntityVisibility(auth, categoryId, topicId, hidden, 'excluded');

        expect(await allBatchIds(auth)).toEqual([shown]);
    });

    it('returns only the caller own cards, even with content:manage_any', async () => {
        const admin = await createUser(['content:manage_own', 'content:manage_any']);
        const other = await createUser();
        const adminCategory = await createCategoryWithTopic(admin.id, 'Admin', 0);
        const otherCategory = await createCategoryWithTopic(other.id, 'Other', 0);
        const ownCard = await createCard(admin, adminCategory.categoryId, adminCategory.topicId, 'Own');
        await createCard(other, otherCategory.categoryId, otherCategory.topicId, 'Someone else');

        expect(await allBatchIds(admin)).toEqual([ownCard]);
    });

    it('skips the excluded card ids', async () => {
        const auth = await createUser();
        const { categoryId, topicId } = await createCategoryWithTopic(auth.id, 'History', 0);
        const first = await createCard(auth, categoryId, topicId, 'First');
        const second = await createCard(auth, categoryId, topicId, 'Second');

        expect(await allBatchIds(auth, [first])).toEqual([second]);
    });

    it('returns no items for a user without cards', async () => {
        const auth = await createUser();
        await createCategoryWithTopic(auth.id, 'Empty', 0);

        expect(await getPlayerBatch(auth, allScope())).toEqual({ items: [] });
    });
});
