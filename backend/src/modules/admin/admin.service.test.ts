import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getAdminOverview } from './admin.service.js';

const mocks = vi.hoisted(() => ({
    countUsers: vi.fn(),
    countEntities: vi.fn(),
    groupActivity: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({
    prisma: {
        user: { count: mocks.countUsers },
        entity: { count: mocks.countEntities },
        userDailyActivity: { groupBy: mocks.groupActivity },
    },
}));

/** 8 Dec 2026, 10:00 UTC: today is 8 Dec in UTC. */
const NOW = new Date('2026-12-08T10:00:00Z');

type Fixture = {
    registeredUsers: number;
    newThisWeek: number;
    notVerified: number;
    entitiesTotal: number;
    entitiesNewThisWeek: number;
    /** One entry per active user with activity in the last 7 days. */
    weekRows: Array<{ playerSeconds: number | null }>;
    /** One entry per day with any activity (`date` is YYYY-MM-DD). */
    dayRows: Array<{ date: string; users: number; playerSeconds: number | null }>;
};

const EMPTY: Fixture = {
    registeredUsers: 0,
    newThisWeek: 0,
    notVerified: 0,
    entitiesTotal: 0,
    entitiesNewThisWeek: 0,
    weekRows: [],
    dayRows: [],
};

/** Answers each Prisma call by its shape, so the service can run its queries in any order. */
function givenDatabase(overrides: Partial<Fixture>) {
    const data = { ...EMPTY, ...overrides };

    mocks.countUsers.mockImplementation(async ({ where }: { where: Record<string, unknown> }) => {
        if ('emailVerifiedAt' in where) return data.notVerified;
        if ('createdAt' in where) return data.newThisWeek;
        return data.registeredUsers;
    });
    mocks.countEntities.mockImplementation(async (args?: { where?: Record<string, unknown> }) =>
        args?.where && 'createdAt' in args.where ? data.entitiesNewThisWeek : data.entitiesTotal,
    );
    mocks.groupActivity.mockImplementation(async ({ by }: { by: string[] }) => {
        if (by.includes('userId')) {
            return data.weekRows.map((row, index) => ({
                userId: `user-${index}`,
                _sum: { playerSeconds: row.playerSeconds },
            }));
        }
        return data.dayRows.map((row) => ({
            activityDate: new Date(`${row.date}T00:00:00.000Z`),
            _count: { userId: row.users },
            _sum: { playerSeconds: row.playerSeconds },
        }));
    });
}

beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
});

afterEach(() => {
    vi.useRealTimers();
    for (const mock of Object.values(mocks)) mock.mockReset();
});

describe('getAdminOverview', () => {
    it('zero-fills the 30-day charts, oldest first, from today and the 29 days before', async () => {
        givenDatabase({
            dayRows: [
                { date: '2026-12-08', users: 3, playerSeconds: 120 },
                { date: '2026-11-09', users: 1, playerSeconds: 60 },
            ],
        });

        const overview = await getAdminOverview(undefined);

        expect(overview.today).toBe('2026-12-08');
        expect(overview.dailyActiveUsers).toHaveLength(30);
        expect(overview.dailyActiveUsers[0]).toEqual({ date: '2026-11-09', users: 1 });
        expect(overview.dailyActiveUsers[1]).toEqual({ date: '2026-11-10', users: 0 });
        expect(overview.dailyActiveUsers.at(-1)).toEqual({ date: '2026-12-08', users: 3 });
        expect(overview.playerTime.days).toHaveLength(30);
        expect(overview.playerTime.days[0]).toEqual({ date: '2026-11-09', seconds: 60 });
        expect(overview.playerTime.days[1]).toEqual({ date: '2026-11-10', seconds: 0 });
        expect(overview.playerTime.days.at(-1)).toEqual({ date: '2026-12-08', seconds: 120 });
        expect(overview.playerTime.totalSeconds).toBe(180);
    });

    it('queries the 7-day and 30-day windows ending today, for active accounts only', async () => {
        givenDatabase({});

        await getAdminOverview(undefined);

        expect(mocks.groupActivity).toHaveBeenCalledWith(
            expect.objectContaining({
                by: ['activityDate'],
                where: {
                    activityDate: { gte: new Date('2026-11-09T00:00:00Z'), lte: new Date('2026-12-08T00:00:00Z') },
                    user: { isActive: true },
                },
            }),
        );
        expect(mocks.groupActivity).toHaveBeenCalledWith(
            expect.objectContaining({
                by: ['userId'],
                where: {
                    activityDate: { gte: new Date('2026-12-02T00:00:00Z'), lte: new Date('2026-12-08T00:00:00Z') },
                    user: { isActive: true },
                },
            }),
        );
        for (const [args] of mocks.countUsers.mock.calls) {
            expect(args.where.isActive).toBe(true);
        }
    });

    it('counts distinct active users in the last 7 days and averages their Player time', async () => {
        givenDatabase({
            registeredUsers: 4,
            weekRows: [{ playerSeconds: 300 }, { playerSeconds: 100 }],
        });

        const overview = await getAdminOverview(undefined);

        expect(overview.activeThisWeek).toEqual({ count: 2, share: 0.5 });
        expect(overview.playerTime.averageSecondsPerActiveUser).toBe(200);
    });

    it('gives a share of 0 and an average of 0 when there are no registered users or no activity', async () => {
        givenDatabase({ registeredUsers: 0 });

        const overview = await getAdminOverview(undefined);

        expect(overview.activeThisWeek).toEqual({ count: 0, share: 0 });
        expect(overview.playerTime.averageSecondsPerActiveUser).toBe(0);
    });

    it('reads the registered and new user counts from the queries', async () => {
        givenDatabase({ registeredUsers: 10, newThisWeek: 2 });

        const overview = await getAdminOverview(undefined);

        expect(overview).toMatchObject({ registeredUsers: 10, newThisWeek: 2 });
    });

    it('counts active accounts whose email is not verified yet', async () => {
        givenDatabase({ notVerified: 3 });

        const overview = await getAdminOverview(undefined);

        expect(overview.notVerified).toBe(3);
        expect(mocks.countUsers).toHaveBeenCalledWith({ where: { isActive: true, emailVerifiedAt: null } });
    });

    it('counts all entities, and the entities created in the last 7 days', async () => {
        givenDatabase({ entitiesTotal: 40, entitiesNewThisWeek: 5 });

        const overview = await getAdminOverview(undefined);

        expect(overview).toMatchObject({ entitiesTotal: 40, entitiesNewThisWeek: 5 });
        expect(mocks.countEntities).toHaveBeenCalledWith();
        expect(mocks.countEntities).toHaveBeenCalledWith({
            where: { createdAt: { gte: new Date('2026-12-02T00:00:00Z') } },
        });
    });

    it('takes "today" from the admin local day, not the UTC day', async () => {
        // 23:30 UTC on 8 Dec is 13:30 on 9 Dec in Kiritimati (UTC+14).
        vi.setSystemTime(new Date('2026-12-08T23:30:00Z'));
        givenDatabase({});

        const overview = await getAdminOverview('Pacific/Kiritimati');

        expect(overview.today).toBe('2026-12-09');
        expect(overview.dailyActiveUsers.at(-1)?.date).toBe('2026-12-09');
        expect(overview.playerTime.days.at(-1)?.date).toBe('2026-12-09');
    });
});
