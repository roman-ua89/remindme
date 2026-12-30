import crypto from 'node:crypto';

import { afterAll, describe, expect, it } from 'vitest';

import type { AuthUser } from '../../middleware/auth.js';
import { resolveActivityDate } from '../../lib/daily-activity.js';
import { prisma } from '../../lib/prisma.js';
import { getScore } from './activity.service.js';

/*
 * Runs against the real database (npm run test:integration). Drops are the cards recalled, summed over every day of the user.
 * These tests send no X-Timezone, so "today" is the UTC day resolveActivityDate gives for the test. Every user is created here
 * with a unique email and removed at the end (its daily rows go with it), so the suite can run on the dev database.
 */

const runId = crypto.randomUUID().slice(0, 8);
const createdUserIds: string[] = [];
const DAY_MS = 24 * 60 * 60 * 1000;

async function createUser(): Promise<AuthUser> {
    const user = await prisma.user.create({
        data: {
            email: `activity-score-${runId}-${createdUserIds.length}@integration.test`,
            passwordHash: 'not-used-by-this-test',
            emailVerifiedAt: new Date(),
        },
    });
    createdUserIds.push(user.id);

    return { id: user.id, roles: [], permissions: [] };
}

/** The UTC-midnight Date of the local day `offset` days from today (negative: in the past). */
function dayOffset(offset: number): Date {
    return new Date(resolveActivityDate(undefined).getTime() + offset * DAY_MS);
}

async function addDay(userId: string, offset: number, values: { recalledCount?: number; playerSeconds?: number }) {
    await prisma.userDailyActivity.create({
        data: { userId, activityDate: dayOffset(offset), ...values },
    });
}

afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('score from recalled cards (database)', () => {
    it('a user with no daily rows has 0 drops and level 1', async () => {
        const user = await createUser();

        expect(await getScore(user, undefined)).toEqual({
            totalDrops: 0,
            level: 1,
            treeStage: 1,
            sunGradation: 1,
            earnedToday: 0,
        });
    });

    it('sums an old day and today, and earnedToday counts today only', async () => {
        const user = await createUser();
        await addDay(user.id, -1, { recalledCount: 2 });
        await addDay(user.id, 0, { recalledCount: 1 });

        expect(await getScore(user, undefined)).toEqual({
            totalDrops: 3,
            level: 2,
            treeStage: 2,
            sunGradation: 1,
            earnedToday: 1,
        });
    });

    it('a long gap between days and an idle day take no drops away', async () => {
        const user = await createUser();
        await addDay(user.id, -60, { recalledCount: 10 });
        await addDay(user.id, -59, { recalledCount: 0 });

        expect(await getScore(user, undefined)).toEqual({
            totalDrops: 10,
            level: 3,
            treeStage: 3,
            sunGradation: 2,
            earnedToday: 0,
        });
    });

    it('Player seconds give no drops', async () => {
        const user = await createUser();
        await addDay(user.id, -1, { playerSeconds: 3600 });
        await addDay(user.id, 0, { playerSeconds: 1800 });

        expect(await getScore(user, undefined)).toEqual({
            totalDrops: 0,
            level: 1,
            treeStage: 1,
            sunGradation: 1,
            earnedToday: 0,
        });
    });
});
