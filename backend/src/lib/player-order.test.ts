import { describe, expect, it } from 'vitest';
import { addDays, type AnsweredMemoryState } from './memory-state.js';
import { pickPack } from './player-order.js';
import type { PlayerOrderCard } from './player-order.js';

const TODAY = new Date('2026-12-30T00:00:00.000Z');
const CREATED = new Date('2026-06-01T00:00:00.000Z');

/** A local day relative to today: at(-1) is yesterday. */
const at = (days: number): Date => addDays(TODAY, days);

/** A card never answered, created on the given day. */
function newCard(id: string, createdOn: number): PlayerOrderCard {
    return { id, memoryState: 'new', recalledSince: null, lastRevisedOn: null, nextOn: null, createdAt: at(createdOn) };
}

/** Answered "Not yet" on `answeredOn`: no series, due the next day. */
function notYet(id: string, answeredOn: number): PlayerOrderCard {
    return {
        id,
        memoryState: 'learning',
        recalledSince: null,
        lastRevisedOn: at(answeredOn),
        nextOn: at(answeredOn + 1),
        createdAt: CREATED,
    };
}

/** In a series that began on `seriesStart`, last answered on `answeredOn`, due on `nextOn`. */
function inSeries(
    id: string,
    memoryState: AnsweredMemoryState,
    seriesStart: number,
    answeredOn: number,
    nextOn: number,
): PlayerOrderCard {
    return {
        id,
        memoryState,
        recalledSince: at(seriesStart),
        lastRevisedOn: at(answeredOn),
        nextOn: at(nextOn),
        createdAt: CREATED,
    };
}

describe('pickPack', () => {
    it('returns no ids for an empty scope', () => {
        expect(pickPack([], TODAY, 3)).toEqual([]);
    });

    it('group 1: forgotten cards come first, the oldest nextOn first', () => {
        const cards = [inSeries('due', 'learning', -9, -2, -1), notYet('recent', -1), notYet('old', -4)];

        expect(pickPack(cards, TODAY, 3)).toEqual(['old', 'recent', 'due']);
    });

    it('group 2: answered cards whose nextOn has come, the oldest nextOn first, before cards not due yet', () => {
        const cards = [
            inSeries('not-due-memorized', 'memorized', -40, -10, 30),
            inSeries('due-today', 'learning', -3, -1, 0),
            inSeries('due-older', 'learning', -6, -4, -3),
        ];

        expect(pickPack(cards, TODAY, 2)).toEqual(['due-older', 'due-today']);
    });

    it('group 3: more new cards come after the due cards, the oldest created first', () => {
        const cards = [
            newCard('new-young', -1),
            newCard('new-old', -30),
            newCard('new-mid', -10),
            inSeries('due', 'learning', -3, -1, 0),
        ];

        expect(pickPack(cards, TODAY, 4)).toEqual(['new-old', 'due', 'new-mid', 'new-young']);
    });

    it('group 4: the rest come last, the nearest nextOn first', () => {
        const cards = [
            inSeries('memorized-far', 'memorized', -40, -10, 30),
            inSeries('learning-soon', 'learning', -3, -1, 2),
            notYet('answered-today', 0),
        ];

        expect(pickPack(cards, TODAY, 3)).toEqual(['answered-today', 'learning-soon', 'memorized-far']);
    });

    it('reserves one place for the oldest new card when the limit is above 1', () => {
        const cards = [newCard('new-young', -1), newCard('new-old', -30), notYet('forgotten', -1)];

        expect(pickPack(cards, TODAY, 2)).toEqual(['new-old', 'forgotten']);
    });

    it('with no new cards, the groups fill the pack and no place is reserved', () => {
        const cards = [
            inSeries('due', 'learning', -3, -1, 0),
            notYet('forgotten', -1),
            inSeries('rest', 'memorized', -40, -10, 30),
        ];

        expect(pickPack(cards, TODAY, 2)).toEqual(['forgotten', 'due']);
    });

    it('with only new cards, the oldest come first', () => {
        const cards = [newCard('young', -1), newCard('old', -30), newCard('mid', -10)];

        expect(pickPack(cards, TODAY, 2)).toEqual(['old', 'mid']);
    });

    it('a limit of 1 takes the first card of the order, with no reserved place', () => {
        const cards = [newCard('new-old', -30), inSeries('due', 'learning', -3, -1, 0)];

        expect(pickPack(cards, TODAY, 1)).toEqual(['due']);
    });

    it('a pre-migration card (learning, no date of its last answer) is due like any answered card, not forgotten', () => {
        const preMigration: PlayerOrderCard = {
            id: 'pre-migration',
            memoryState: 'learning',
            recalledSince: null,
            lastRevisedOn: null,
            nextOn: at(-1),
            createdAt: CREATED,
        };
        const cards = [preMigration, inSeries('due-older', 'learning', -9, -6, -5)];

        expect(pickPack(cards, TODAY, 2)).toEqual(['due-older', 'pre-migration']);
    });

    it('a card answered "Not yet" today is in the rest, not among the forgotten cards', () => {
        const cards = [notYet('not-yet-today', 0), inSeries('due', 'learning', -3, -1, 0)];

        expect(pickPack(cards, TODAY, 1)).toEqual(['due']);
        expect(pickPack(cards, TODAY, 2)).toEqual(['due', 'not-yet-today']);
    });

    it('fewer cards than the limit returns every card once', () => {
        const cards = [newCard('new', -30), notYet('forgotten', -1)];

        expect(pickPack(cards, TODAY, 10)).toEqual(['new', 'forgotten']);
    });

    it('cards with equal dates come out in random order', () => {
        const cards = [inSeries('a', 'learning', -3, -1, 0), inSeries('b', 'learning', -3, -1, 0)];
        const firsts = new Set<string>();

        for (let run = 0; run < 100; run += 1) {
            firsts.add(pickPack(cards, TODAY, 1)[0]);
        }

        expect([...firsts].sort()).toEqual(['a', 'b']);
    });
});
