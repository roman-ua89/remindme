import type { AdminOverviewResponse } from '@remindme/contracts/admin';

import { resolveActivityDate } from '../../lib/daily-activity.js';
import { prisma } from '../../lib/prisma.js';

const DAY_MS = 24 * 60 * 60 * 1000;
/** The Daily active users and Time in Player charts: today and the 29 days before. */
const TREND_DAYS = 30;
/** "This week": today and the 6 days before. */
const WEEK_DAYS = 7;

function addDays(day: Date, days: number): Date {
    return new Date(day.getTime() + days * DAY_MS);
}

function toDateString(date: Date): string {
    return date.toISOString().slice(0, 10);
}

/** Activity rows of active accounts only, between two local days (both inclusive; UTC-midnight Dates). */
function activityBetween(from: Date, to: Date) {
    return { activityDate: { gte: from, lte: to }, user: { isActive: true } };
}

/**
 * Admin Overview numbers. "Today" and the windows follow the admin's local day from the X-Timezone header.
 * Activity counts only accounts with isActive = true; rows dated after today (users ahead of the admin) are left out.
 */
export async function getAdminOverview(timeZone: string | undefined): Promise<AdminOverviewResponse> {
    const now = new Date();
    const today = resolveActivityDate(timeZone, now);
    const weekStart = addDays(today, -(WEEK_DAYS - 1));
    const trendStart = addDays(today, -(TREND_DAYS - 1));

    const [registeredUsers, newThisWeek, notVerified, entitiesTotal, entitiesNewThisWeek, weekByUser, trendByDay] =
        await Promise.all([
            prisma.user.count({ where: { isActive: true } }),
            prisma.user.count({ where: { isActive: true, createdAt: { gte: weekStart } } }),
            prisma.user.count({ where: { isActive: true, emailVerifiedAt: null } }),
            prisma.entity.count(),
            prisma.entity.count({ where: { createdAt: { gte: weekStart } } }),
            // One group per user active in the week: the group count is COUNT(DISTINCT user_id).
            prisma.userDailyActivity.groupBy({
                by: ['userId'],
                where: activityBetween(weekStart, today),
                _sum: { playerSeconds: true },
            }),
            // One group per day with any activity; each user has at most one row per day, so the row count is the user count.
            prisma.userDailyActivity.groupBy({
                by: ['activityDate'],
                where: activityBetween(trendStart, today),
                _count: { userId: true },
                _sum: { playerSeconds: true },
            }),
        ]);

    const activeWeekCount = weekByUser.length;
    const activeWeekSeconds = weekByUser.reduce((total, row) => total + (row._sum.playerSeconds ?? 0), 0);

    const trendByDate = new Map(trendByDay.map((row) => [toDateString(row.activityDate), row] as const));
    const trendDates = Array.from({ length: TREND_DAYS }, (_, index) => toDateString(addDays(trendStart, index)));
    const playerDays = trendDates.map((date) => ({ date, seconds: trendByDate.get(date)?._sum.playerSeconds ?? 0 }));

    return {
        generatedAt: now.toISOString(),
        today: toDateString(today),
        registeredUsers,
        activeThisWeek: {
            count: activeWeekCount,
            share: registeredUsers === 0 ? 0 : activeWeekCount / registeredUsers,
        },
        newThisWeek,
        notVerified,
        entitiesTotal,
        entitiesNewThisWeek,
        dailyActiveUsers: trendDates.map((date) => ({ date, users: trendByDate.get(date)?._count.userId ?? 0 })),
        playerTime: {
            days: playerDays,
            totalSeconds: playerDays.reduce((total, day) => total + day.seconds, 0),
            averageSecondsPerActiveUser: activeWeekCount === 0 ? 0 : activeWeekSeconds / activeWeekCount,
        },
    };
}
