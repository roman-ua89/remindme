import type { Prisma } from '@prisma/client';

/** Request header carrying the client's IANA timezone (e.g. `Europe/Kyiv`). */
export const TIMEZONE_HEADER = 'X-Timezone';

export type DailyActivityKind = 'revised' | 'skipped';

function isValidTimeZone(timeZone: string): boolean {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone });
        return true;
    } catch {
        return false;
    }
}

/**
 * Today's calendar day in the given timezone as a UTC-midnight Date (what Prisma expects for `@db.Date`).
 * Missing or invalid timezones fall back to UTC.
 */
export function resolveActivityDate(timeZone: string | undefined, now = new Date()): Date {
    const zone = timeZone && isValidTimeZone(timeZone) ? timeZone : 'UTC';
    // en-CA formats as YYYY-MM-DD
    const ymd = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
    return new Date(`${ymd}T00:00:00.000Z`);
}

export async function recordDailyActivity(
    tx: Prisma.TransactionClient,
    userId: string,
    activityDate: Date,
    kind: DailyActivityKind,
): Promise<void> {
    const field = kind === 'revised' ? 'revisedCount' : 'skippedCount';

    await tx.userDailyActivity.upsert({
        where: { userId_activityDate: { userId, activityDate } },
        create: { userId, activityDate, [field]: 1 },
        update: { [field]: { increment: 1 } },
    });
}

/** Counts one recalled card on the day; called only when a Done is the card's first answer of that local day (see reviseEntity). */
export async function recordRecalledCard(
    tx: Prisma.TransactionClient,
    userId: string,
    activityDate: Date,
): Promise<void> {
    await tx.userDailyActivity.upsert({
        where: { userId_activityDate: { userId, activityDate } },
        create: { userId, activityDate, recalledCount: 1 },
        update: { recalledCount: { increment: 1 } },
    });
}

/** True when the card was last answered (Done or Skip) on the given local day or later. Never answered = false. */
export function isAnsweredOnDay(lastRevisedOn: Date | null, activityDate: Date): boolean {
    return lastRevisedOn !== null && lastRevisedOn >= activityDate;
}

/** Adds Player time to the day's row; increments (never overwrites) so concurrent tabs can't clobber each other. */
export async function recordPlayerSeconds(
    client: Prisma.TransactionClient,
    userId: string,
    activityDate: Date,
    seconds: number,
): Promise<{ activityDate: Date; revisedCount: number; skippedCount: number; playerSeconds: number }> {
    return client.userDailyActivity.upsert({
        where: { userId_activityDate: { userId, activityDate } },
        create: { userId, activityDate, playerSeconds: seconds },
        update: { playerSeconds: { increment: seconds } },
        select: { activityDate: true, revisedCount: true, skippedCount: true, playerSeconds: true },
    });
}
