import { describe, expect, it } from 'vitest';
import { addDays, memoryAfterRecall, memoryAfterSkip, memoryStep } from './memory-state.js';

const SERIES_START = new Date('2026-11-01T00:00:00.000Z');

describe('memoryAfterRecall', () => {
    it('a series of 0 days is Learning, due on its day 3', () => {
        expect(memoryAfterRecall(SERIES_START, SERIES_START)).toEqual({
            memoryState: 'learning',
            nextOn: addDays(SERIES_START, 3),
        });
    });

    it('a series of 2 days is still Learning, due on its day 3', () => {
        expect(memoryAfterRecall(SERIES_START, addDays(SERIES_START, 2))).toEqual({
            memoryState: 'learning',
            nextOn: addDays(SERIES_START, 3),
        });
    });

    it('a series of 3 days is Learning, due on its day 7', () => {
        expect(memoryAfterRecall(SERIES_START, addDays(SERIES_START, 3))).toEqual({
            memoryState: 'learning',
            nextOn: addDays(SERIES_START, 7),
        });
    });

    it('a series of 6 days is Learning, due on its day 7', () => {
        expect(memoryAfterRecall(SERIES_START, addDays(SERIES_START, 6))).toEqual({
            memoryState: 'learning',
            nextOn: addDays(SERIES_START, 7),
        });
    });

    it('a series of 7 days is Memorized, due 30 days after today', () => {
        const today = addDays(SERIES_START, 7);

        expect(memoryAfterRecall(SERIES_START, today)).toEqual({
            memoryState: 'memorized',
            nextOn: addDays(today, 30),
        });
    });

    it('the first "I remember" after a long break makes a Learning card Memorized: the break counts in the series', () => {
        // Six months after the series began, with no "Not yet" in between: Memorized, due 30 days after today.
        const today = addDays(SERIES_START, 183);

        expect(memoryAfterRecall(SERIES_START, today)).toEqual({
            memoryState: 'memorized',
            nextOn: addDays(today, 30),
        });
    });
});

describe('memoryAfterSkip', () => {
    it('is Learning and due the day after the last answer, across a month end', () => {
        expect(memoryAfterSkip(new Date('2026-11-30T00:00:00.000Z'))).toEqual({
            memoryState: 'learning',
            nextOn: new Date('2026-12-01T00:00:00.000Z'),
        });
    });
});

describe('memoryStep', () => {
    it('is 0 with no series, so a new card or one after "Not yet" shows no dots', () => {
        expect(memoryStep(null, null)).toBe(0);
        expect(memoryStep(null, SERIES_START)).toBe(0);
    });

    it('is 1 for a series of 0 days', () => {
        expect(memoryStep(SERIES_START, SERIES_START)).toBe(1);
    });

    it('is 1 for a series of 2 days', () => {
        expect(memoryStep(SERIES_START, addDays(SERIES_START, 2))).toBe(1);
    });

    it('is 2 for a series of 3 days', () => {
        expect(memoryStep(SERIES_START, addDays(SERIES_START, 3))).toBe(2);
    });

    it('is 2 for a series of 7 days', () => {
        expect(memoryStep(SERIES_START, addDays(SERIES_START, 7))).toBe(2);
    });
});
