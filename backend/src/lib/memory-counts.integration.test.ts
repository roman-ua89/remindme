import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import type { AuthUser } from '../middleware/auth.js';
import { getCategory, listCategories } from '../modules/categories/categories.service.js';
import { createEntity, reviseEntity, setEntityVisibility } from '../modules/entities/entities.service.js';
import { getLibraryStats } from '../modules/stats/stats.service.js';
import { getTopic, listTopics } from '../modules/topics/topics.service.js';
import { resolveActivityDate } from './daily-activity.js';
import { prisma } from './prisma.js';

/*
 * Runs against the real database (npm run test:integration). Category, topic and library memory counts take in the
 * included cards only, by memory state. Every row is created here with unique emails and removed at the end, so the suite
 * can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;

function addDays(day: Date, days: number): Date {
    return new Date(day.getTime() + days * DAY_MS);
}

/**
 * Topic one: a new card, a hidden new card, a learning card and a memorized card (a 7-day series, answered today).
 * Topic two: one hidden card that was answered, so it is learning but hidden.
 */
async function seedLibrary() {
    const user = await prisma.user.create({
        data: {
            email: `memory-counts-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);

    const category = await prisma.category.create({ data: { userId: user.id, name: 'Category', position: 0 } });
    const topicOne = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic one', position: 1 } });
    const topicTwo = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic two', position: 0 } });
    const auth: AuthUser = { id: user.id, roles: [], permissions: ['content:manage_own'] };
    const categoryId = category.id;

    const create = (topicId: string, title: string) =>
        createEntity(auth, categoryId, topicId, { title, recallMode: true, blocks: [] });

    await create(topicOne.id, 'New');
    const hiddenNew = await create(topicOne.id, 'Hidden new');
    const learning = await create(topicOne.id, 'Learning');
    const memorized = await create(topicOne.id, 'Memorized');
    const hiddenLearning = await create(topicTwo.id, 'Hidden learning');

    await setEntityVisibility(auth, categoryId, topicOne.id, hiddenNew.id, 'excluded');
    await reviseEntity(auth, categoryId, topicOne.id, learning.id);
    const today = resolveActivityDate(undefined);
    await prisma.entity.update({
        where: { id: memorized.id },
        data: { recalledSince: addDays(today, -7), lastRevisedOn: addDays(today, -1) },
    });
    await reviseEntity(auth, categoryId, topicOne.id, memorized.id);
    await reviseEntity(auth, categoryId, topicTwo.id, hiddenLearning.id);
    await setEntityVisibility(auth, categoryId, topicTwo.id, hiddenLearning.id, 'excluded');

    return { auth, categoryId, topicOneId: topicOne.id, topicTwoId: topicTwo.id };
}

afterAll(async () => {
    // Removes whatever this run created, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('memory counts without hidden cards (database)', () => {
    it('a category counts its included cards per memory state, and its card count includes the hidden ones', async () => {
        const { auth, categoryId } = await seedLibrary();

        const category = await getCategory(auth, categoryId);

        expect(category.entityCount).toBe(5);
        expect(category.memory).toEqual({ new: 1, learning: 1, memorized: 1 });
    });

    it('the category list gives the same memory counts', async () => {
        const { auth, categoryId } = await seedLibrary();

        const page = await listCategories(auth, { page: 1, pageSize: 20 });

        expect(page.items.find((item) => item.id === categoryId)?.memory).toEqual({
            new: 1,
            learning: 1,
            memorized: 1,
        });
    });

    it('a topic counts only its own included cards', async () => {
        const { auth, categoryId, topicOneId, topicTwoId } = await seedLibrary();

        const topicOne = await getTopic(auth, categoryId, topicOneId);
        const topicTwo = await getTopic(auth, categoryId, topicTwoId);

        expect(topicOne.entityCount).toBe(4);
        expect(topicOne.memory).toEqual({ new: 1, learning: 1, memorized: 1 });
        expect(topicTwo.memory).toEqual({ new: 0, learning: 0, memorized: 0 });
        expect(topicTwo.visibility).toBe('excluded');
    });

    it('the topic list gives the same memory counts per topic', async () => {
        const { auth, categoryId, topicOneId, topicTwoId } = await seedLibrary();

        const page = await listTopics(auth, categoryId, { page: 1, pageSize: 20 });
        const memoryById = new Map(page.items.map((topic) => [topic.id, topic.memory]));

        expect(memoryById.get(topicOneId)).toEqual({ new: 1, learning: 1, memorized: 1 });
        expect(memoryById.get(topicTwoId)).toEqual({ new: 0, learning: 0, memorized: 0 });
    });

    it('the library counts only included cards by state, and includedEntitiesCount is their sum', async () => {
        const { auth } = await seedLibrary();

        const stats = await getLibraryStats(auth);

        expect(stats.entitiesCount).toBe(5);
        expect(stats.memory).toEqual({ new: 1, learning: 1, memorized: 1 });
        expect(stats.includedEntitiesCount).toBe(3);
    });
});
