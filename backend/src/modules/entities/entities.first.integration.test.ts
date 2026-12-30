import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import { createFirstEntitySchema } from '@remindme/contracts/entities';

import type { AuthUser } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';
import { createFirstEntity, getFirstEntityTarget } from './entities.service.js';

/*
 * Runs against the real database (npm run test:integration). The first card is saved in one transaction: a category and a
 * topic are created only when the user has no topic yet, otherwise the card goes into the earliest topic. Every row is
 * created here with unique emails and removed at the end, so the suite can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];

async function createUser(
    access: Pick<AuthUser, 'roles' | 'permissions'> = { roles: [], permissions: ['content:manage_own'] },
) {
    const user = await prisma.user.create({
        data: {
            email: `entity-first-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);
    const auth: AuthUser = { id: user.id, ...access };

    return { auth, userId: user.id };
}

// Parsed the way the route parses a request body, so the contract's trim and defaults are what gets tested.
function firstCardInput(title: string, categoryName: string, topicName: string) {
    return createFirstEntitySchema.parse({ title, categoryName, topicName, blocks: [] });
}

afterAll(async () => {
    // Removes whatever this run created, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('first card (database)', () => {
    it('with no category creates the category, the topic and the card, and sets the flag', async () => {
        const { auth, userId } = await createUser();

        const card = await createFirstEntity(auth, firstCardInput('Term', 'Languages', 'Verbs'));

        const category = await prisma.category.findFirstOrThrow({ where: { userId } });
        const topic = await prisma.topic.findFirstOrThrow({ where: { categoryId: category.id } });
        expect(category).toMatchObject({ name: 'Languages', position: 0 });
        expect(topic).toMatchObject({ name: 'Verbs', position: 0 });
        expect(card).toMatchObject({ title: 'Term', categoryId: category.id, topicId: topic.id });
        expect(await prisma.entity.count({ where: { topicId: topic.id } })).toBe(1);

        const user = await prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { firstEntityCreatedAt: true },
        });
        expect(user.firstEntityCreatedAt).not.toBeNull();
    });

    it('with a category that has no topic adds a new category after it, with the sent names', async () => {
        const { auth, userId } = await createUser();
        const empty = await prisma.category.create({ data: { userId, name: 'Empty', position: 0 } });

        const card = await createFirstEntity(auth, firstCardInput('Term', 'Languages', 'Verbs'));

        const categories = await prisma.category.findMany({ where: { userId }, orderBy: { position: 'asc' } });
        expect(categories.map((category) => [category.name, category.position])).toEqual([
            ['Empty', 0],
            ['Languages', 1],
        ]);
        expect(card.categoryId).not.toBe(empty.id);
        expect(card.categoryId).toBe(categories[1]?.id);
        expect(await prisma.topic.count({ where: { categoryId: empty.id } })).toBe(0);
    });

    it('with several topics uses the earliest one and ignores the sent names', async () => {
        const { auth, userId } = await createUser();
        // The later category has the lower position, so only createdAt decides which topic is the earliest.
        const late = await prisma.category.create({ data: { userId, name: 'Late', position: 0 } });
        const early = await prisma.category.create({ data: { userId, name: 'Early', position: 1 } });
        await prisma.topic.create({
            data: { categoryId: late.id, name: 'Late topic', position: 0, createdAt: new Date('2024-02-01T00:00:00Z') },
        });
        const earliestTopic = await prisma.topic.create({
            data: {
                categoryId: early.id,
                name: 'Early topic',
                position: 0,
                createdAt: new Date('2024-01-01T00:00:00Z'),
            },
        });

        const card = await createFirstEntity(auth, firstCardInput('Term', 'Ignored category', 'Ignored topic'));

        expect(card).toMatchObject({ categoryId: early.id, topicId: earliestTopic.id });
        expect(await prisma.category.count({ where: { userId } })).toBe(2);
        expect(await prisma.topic.count({ where: { name: 'Ignored topic' } })).toBe(0);
        expect(await prisma.topic.count({ where: { category: { userId } } })).toBe(2);
    });

    it('two parallel saves give one category and two cards', async () => {
        const { auth, userId } = await createUser();

        const [first, second] = await Promise.all([
            createFirstEntity(auth, firstCardInput('One', 'Languages', 'Verbs')),
            createFirstEntity(auth, firstCardInput('Two', 'Other', 'Other')),
        ]);

        expect(first.categoryId).toBe(second.categoryId);
        expect(first.topicId).toBe(second.topicId);
        expect(await prisma.category.count({ where: { userId } })).toBe(1);
        expect(await prisma.topic.count({ where: { category: { userId } } })).toBe(1);
        expect(await prisma.entity.count({ where: { topicId: first.topicId } })).toBe(2);
    });

    it('a save that fails inside the transaction leaves no category, topic or flag', async () => {
        const { auth, userId } = await createUser();
        const input = createFirstEntitySchema.parse({
            title: 'Broken',
            categoryName: 'Languages',
            topicName: 'Verbs',
            // A media asset that does not exist: the block insert fails inside the transaction.
            blocks: [{ blockType: 'image', position: 0, mediaAssetId: crypto.randomUUID() }],
        });

        await expect(createFirstEntity(auth, input)).rejects.toMatchObject({ code: 'P2003' });

        expect(await prisma.category.count({ where: { userId } })).toBe(0);
        expect(await prisma.topic.count({ where: { category: { userId } } })).toBe(0);
        const user = await prisma.user.findUniqueOrThrow({
            where: { id: userId },
            select: { firstEntityCreatedAt: true },
        });
        expect(user.firstEntityCreatedAt).toBeNull();
    });

    it('GET has target null when the user has a category but no topic', async () => {
        const { auth, userId } = await createUser();
        await prisma.category.create({ data: { userId, name: 'Empty', position: 0 } });

        expect(await getFirstEntityTarget(auth)).toEqual({ target: null });
    });

    it('GET names the topic the first card goes into', async () => {
        const { auth, userId } = await createUser();
        const category = await prisma.category.create({ data: { userId, name: 'Languages', position: 0 } });
        const topic = await prisma.topic.create({ data: { categoryId: category.id, name: 'Verbs', position: 0 } });

        expect(await getFirstEntityTarget(auth)).toEqual({
            target: {
                categoryId: category.id,
                categoryName: 'Languages',
                topicId: topic.id,
                topicName: 'Verbs',
            },
        });
    });

    it('an admin (content:manage_any) only sees their own topics: no target from another user, and the card goes into their own topic', async () => {
        // The other user's topic is earlier than anything the admin creates, so only the owner filter keeps it out.
        const other = await createUser();
        const otherCategory = await prisma.category.create({
            data: { userId: other.userId, name: 'Other', position: 0 },
        });
        const otherTopic = await prisma.topic.create({
            data: {
                categoryId: otherCategory.id,
                name: 'Other topic',
                position: 0,
                createdAt: new Date('2024-01-01T00:00:00Z'),
            },
        });
        const admin = await createUser({ roles: ['admin'], permissions: ['content:manage_own', 'content:manage_any'] });

        expect(await getFirstEntityTarget(admin.auth)).toEqual({ target: null });

        const card = await createFirstEntity(admin.auth, firstCardInput('Term', 'Admin category', 'Admin topic'));

        const adminTopic = await prisma.topic.findFirstOrThrow({ where: { category: { userId: admin.userId } } });
        expect(adminTopic.name).toBe('Admin topic');
        expect(card).toMatchObject({ topicId: adminTopic.id });
        expect(card.topicId).not.toBe(otherTopic.id);
        expect(await prisma.entity.count({ where: { topicId: otherTopic.id } })).toBe(0);
        expect(await prisma.topic.count({ where: { categoryId: otherCategory.id } })).toBe(1);
    });
});
