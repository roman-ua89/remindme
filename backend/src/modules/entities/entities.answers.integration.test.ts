import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import type { PlayerBatchRequest } from '@remindme/contracts/player';

import type { AuthUser } from '../../middleware/auth.js';
import { resolveActivityDate } from '../../lib/daily-activity.js';
import { prisma } from '../../lib/prisma.js';
import { getPlayerBatch } from '../player/player.service.js';
import { createEntity, reviseEntity, skipEntity } from './entities.service.js';

/*
 * Runs against the real database (npm run test:integration). Answers are counted per local day. These tests send no
 * X-Timezone, so the day is UTC, the same day resolveActivityDate gives for the test. Every row is created here with unique
 * emails and removed at the end, so the suite can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;

async function setUpCard() {
    const user = await prisma.user.create({
        data: {
            email: `entity-answers-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);

    const category = await prisma.category.create({ data: { userId: user.id, name: 'Category', position: 0 } });
    const topic = await prisma.topic.create({ data: { categoryId: category.id, name: 'Topic', position: 0 } });
    const auth: AuthUser = { id: user.id, roles: [], permissions: ['content:manage_own'] };
    const card = await createEntity(auth, category.id, topic.id, { title: 'Term', recallMode: true, blocks: [] });

    return { auth, userId: user.id, categoryId: category.id, topicId: topic.id, entityId: card.id };
}

function today(): Date {
    return resolveActivityDate(undefined);
}

function addDays(day: Date, days: number): Date {
    return new Date(day.getTime() + days * DAY_MS);
}

async function readCard(entityId: string) {
    return prisma.entity.findUniqueOrThrow({
        where: { id: entityId },
        select: {
            revisedCount: true,
            skippedCount: true,
            recalledSince: true,
            lastRevisedOn: true,
            memoryState: true,
            nextOn: true,
        },
    });
}

async function readDay(userId: string, activityDate: Date) {
    return prisma.userDailyActivity.findUniqueOrThrow({
        where: { userId_activityDate: { userId, activityDate } },
        select: { revisedCount: true, skippedCount: true, recalledCount: true },
    });
}

afterAll(async () => {
    // Removes whatever this run created, in the order the RESTRICT on topics needs.
    await prisma.topic.deleteMany({ where: { category: { userId: { in: createdUserIds } } } });
    await prisma.category.deleteMany({ where: { userId: { in: createdUserIds } } });
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('answers and recalled cards (database)', () => {
    it('a new card is New, with no series and no next day', async () => {
        const { entityId } = await setUpCard();

        expect(await readCard(entityId)).toMatchObject({
            memoryState: 'new',
            recalledSince: null,
            lastRevisedOn: null,
            nextOn: null,
        });
    });

    it('the first "I remember" of the day sets both dates and counts one recalled card', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();

        await reviseEntity(auth, categoryId, topicId, entityId);

        const day = today();
        const card = await readCard(entityId);
        expect(card.lastRevisedOn).toEqual(day);
        expect(card.recalledSince).toEqual(day);
        expect(card.revisedCount).toBe(1);
        // A series of 0 days: Learning, due on its day 3.
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(day, 3));
        expect(await readDay(userId, day)).toEqual({ revisedCount: 1, skippedCount: 0, recalledCount: 1 });
    });

    it('a second "I remember" on the same day keeps the series and does not count the card again', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        await reviseEntity(auth, categoryId, topicId, entityId);

        await reviseEntity(auth, categoryId, topicId, entityId);

        const day = today();
        const card = await readCard(entityId);
        expect(card.recalledSince).toEqual(day);
        expect(card.revisedCount).toBe(2);
        // The same day again changes neither the state nor the next day.
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(day, 3));
        expect(await readDay(userId, day)).toEqual({ revisedCount: 2, skippedCount: 0, recalledCount: 1 });
    });

    it('a series of 3 days is Learning, due on its day 7', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();
        const day = today();
        const seriesStart = addDays(day, -3);
        await prisma.entity.update({
            where: { id: entityId },
            data: { recalledSince: seriesStart, lastRevisedOn: addDays(day, -1) },
        });

        await reviseEntity(auth, categoryId, topicId, entityId);

        const card = await readCard(entityId);
        expect(card.recalledSince).toEqual(seriesStart);
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(seriesStart, 7));
    });

    it('a series of 7 days is Memorized, due 30 days from today', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();
        const day = today();
        const seriesStart = addDays(day, -7);
        await prisma.entity.update({
            where: { id: entityId },
            data: { recalledSince: seriesStart, lastRevisedOn: addDays(day, -1) },
        });

        await reviseEntity(auth, categoryId, topicId, entityId);

        const card = await readCard(entityId);
        expect(card.recalledSince).toEqual(seriesStart);
        expect(card.memoryState).toBe('memorized');
        expect(card.nextOn).toEqual(addDays(day, 30));
    });

    it('"Not yet" after a memorized card makes it Learning, due the next day', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        const day = today();
        await prisma.entity.update({
            where: { id: entityId },
            data: { recalledSince: addDays(day, -7), lastRevisedOn: addDays(day, -1) },
        });
        await reviseEntity(auth, categoryId, topicId, entityId);
        expect((await readCard(entityId)).memoryState).toBe('memorized');

        await skipEntity(auth, categoryId, topicId, entityId);

        const card = await readCard(entityId);
        expect(card.recalledSince).toBeNull();
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(day, 1));
        expect(await readDay(userId, day)).toEqual({ revisedCount: 1, skippedCount: 1, recalledCount: 1 });
    });

    it('two parallel first "I remember" presses count one recalled card', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();

        await Promise.all([
            reviseEntity(auth, categoryId, topicId, entityId),
            reviseEntity(auth, categoryId, topicId, entityId),
        ]);

        const card = await readCard(entityId);
        expect(card.revisedCount).toBe(2);
        expect(await readDay(userId, today())).toEqual({ revisedCount: 2, skippedCount: 0, recalledCount: 1 });
    });

    it('"Not yet" ends the series and keeps the recalled card of the day', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        await reviseEntity(auth, categoryId, topicId, entityId);

        await skipEntity(auth, categoryId, topicId, entityId);

        const day = today();
        const card = await readCard(entityId);
        expect(card.recalledSince).toBeNull();
        expect(card.lastRevisedOn).toEqual(day);
        expect(card.skippedCount).toBe(1);
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(day, 1));
        expect(await readDay(userId, day)).toEqual({ revisedCount: 1, skippedCount: 1, recalledCount: 1 });
    });

    it('"I remember" after "Not yet" on the same day starts no series and counts no card', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        await reviseEntity(auth, categoryId, topicId, entityId);
        await skipEntity(auth, categoryId, topicId, entityId);

        await reviseEntity(auth, categoryId, topicId, entityId);

        const day = today();
        const card = await readCard(entityId);
        expect(card.recalledSince).toBeNull();
        expect(card.lastRevisedOn).toEqual(day);
        // The answer after "Not yet" changes nothing: the card stays Learning, due tomorrow.
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(day, 1));
        expect(await readDay(userId, day)).toEqual({ revisedCount: 2, skippedCount: 1, recalledCount: 1 });
    });

    it('the next day gives a recalled card again and keeps an existing recalledSince', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        await reviseEntity(auth, categoryId, topicId, entityId);
        // Pretend the series began two days ago and the last answer was yesterday, so the next press is the day's first.
        const day = today();
        const seriesStart = new Date(day.getTime() - 2 * DAY_MS);
        await prisma.entity.update({
            where: { id: entityId },
            data: { recalledSince: seriesStart, lastRevisedOn: new Date(day.getTime() - DAY_MS) },
        });

        await reviseEntity(auth, categoryId, topicId, entityId);

        const card = await readCard(entityId);
        expect(card.lastRevisedOn).toEqual(day);
        expect(card.recalledSince).toEqual(seriesStart);
        expect(await readDay(userId, day)).toEqual({ revisedCount: 2, skippedCount: 0, recalledCount: 2 });
    });

    it('a "Not yet" from an earlier timezone does not move the day back, so the card gives no second drop', async () => {
        const { auth, userId, categoryId, topicId, entityId } = await setUpCard();
        const kiritimatiDay = resolveActivityDate('Pacific/Kiritimati');
        await reviseEntity(auth, categoryId, topicId, entityId, 'Pacific/Kiritimati');
        // Kiritimati is UTC+14 and Pago Pago UTC-11, 25 hours apart, so Pago Pago's day is always the earlier one.
        await skipEntity(auth, categoryId, topicId, entityId, 'Pacific/Pago_Pago');
        // The "Not yet" from the earlier zone keeps the day Kiritimati set, so the next day is the one after it.
        expect((await readCard(entityId)).nextOn).toEqual(addDays(kiritimatiDay, 1));

        await reviseEntity(auth, categoryId, topicId, entityId, 'Pacific/Kiritimati');

        const card = await readCard(entityId);
        expect(card.lastRevisedOn).toEqual(kiritimatiDay);
        expect(card.recalledSince).toBeNull();
        expect(card.memoryState).toBe('learning');
        expect(card.nextOn).toEqual(addDays(kiritimatiDay, 1));
        expect(await readDay(userId, kiritimatiDay)).toEqual({ revisedCount: 2, skippedCount: 0, recalledCount: 1 });
    });

    it('the Player batch marks a card answered today before and after its answer', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();
        const input: PlayerBatchRequest = { scope: { type: 'topic', topicId }, excludeEntityIds: [], limit: 10 };

        const before = await getPlayerBatch(auth, input);
        expect(before.items.map((item) => [item.id, item.answeredToday])).toEqual([[entityId, false]]);

        await reviseEntity(auth, categoryId, topicId, entityId);

        const after = await getPlayerBatch(auth, input);
        expect(after.items.map((item) => [item.id, item.answeredToday])).toEqual([[entityId, true]]);
    });

    it('"I remember" on a new card gives Learning, one dot and the answer day', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();

        const answered = await reviseEntity(auth, categoryId, topicId, entityId);

        expect(answered).toMatchObject({
            memoryState: 'learning',
            memoryStep: 1,
            lastRevisedOn: today().toISOString().slice(0, 10),
        });
    });

    it('"I remember" that ends a series of 3 days gives two dots', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();
        const day = today();
        await prisma.entity.update({
            where: { id: entityId },
            data: { recalledSince: addDays(day, -3), lastRevisedOn: addDays(day, -1) },
        });

        const answered = await reviseEntity(auth, categoryId, topicId, entityId);

        expect(answered).toMatchObject({
            memoryState: 'learning',
            memoryStep: 2,
            lastRevisedOn: day.toISOString().slice(0, 10),
        });
    });

    it('"Not yet" leaves no dots and keeps the answer day', async () => {
        const { auth, categoryId, topicId, entityId } = await setUpCard();
        await reviseEntity(auth, categoryId, topicId, entityId);

        const skipped = await skipEntity(auth, categoryId, topicId, entityId);

        expect(skipped).toMatchObject({
            memoryState: 'learning',
            memoryStep: 0,
            lastRevisedOn: today().toISOString().slice(0, 10),
        });
    });
});
