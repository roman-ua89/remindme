/*
 * Card memory states. The dates each answer sets are in `backend/docs/DATA.md` section 5; the rules behind the states
 * are in `frontend/docs/PLAYER.md`. Days are local calendar days as UTC-midnight Dates, the form Prisma uses for
 * `@db.Date` and resolveActivityDate returns. Only an answer calls these functions; time alone never changes a card's
 * state.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** A series this many days long (from its first "I remember" to the latest one) makes the card Memorized. */
export const MEMORIZED_SERIES_DAYS = 7;
/** A memorized card comes back this many days after its "I remember". */
export const MEMORIZED_INTERVAL_DAYS = 30;

/** The state an answer leaves a card in. A card is never set back to `new` by an answer. */
export type AnsweredMemoryState = 'learning' | 'memorized';

export interface MemoryOutcome {
    memoryState: AnsweredMemoryState;
    /** The local day the card is due again. */
    nextOn: Date;
}

export function addDays(day: Date, days: number): Date {
    return new Date(day.getTime() + days * DAY_MS);
}

/** Whole days from `from` to `to`, both local days. */
export function daysBetween(from: Date, to: Date): number {
    return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

/**
 * The state after "I remember" on `today`, the card's first answer of that day. The series runs from `seriesStart`
 * (the stored recalled_since, or today when the series starts now) to today. Series 0–2 days: due on its day 3;
 * 3–6 days: due on its day 7; 7 days or more: memorized, due 30 days after today.
 */
export function memoryAfterRecall(seriesStart: Date, today: Date): MemoryOutcome {
    const seriesDays = daysBetween(seriesStart, today);
    if (seriesDays >= MEMORIZED_SERIES_DAYS) {
        return { memoryState: 'memorized', nextOn: addDays(today, MEMORIZED_INTERVAL_DAYS) };
    }
    if (seriesDays >= 3) {
        return { memoryState: 'learning', nextOn: addDays(seriesStart, 7) };
    }
    return { memoryState: 'learning', nextOn: addDays(seriesStart, 3) };
}

/**
 * "Not yet" ends the series, so the card is Learning and due the day after its last answer. `lastAnsweredOn` is the
 * card's last_revised_on after the answer's claim, so an earlier timezone cannot move the date back.
 */
export function memoryAfterSkip(lastAnsweredOn: Date): MemoryOutcome {
    return { memoryState: 'learning', nextOn: addDays(lastAnsweredOn, 1) };
}

/**
 * The filled dots of a card, from its series: 0 with no series (never answered, or the last answer was "Not yet"),
 * 1 for a series under 3 days, 2 for 3 days or longer. `lastRevisedOn` is the series' latest answer.
 */
export function memoryStep(recalledSince: Date | null, lastRevisedOn: Date | null): 0 | 1 | 2 {
    if (recalledSince === null) {
        return 0;
    }
    const seriesDays = daysBetween(recalledSince, lastRevisedOn ?? recalledSince);
    return seriesDays >= 3 ? 2 : 1;
}
