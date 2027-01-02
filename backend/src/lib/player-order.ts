/*
 * The order of a Player pack, see `frontend/docs/PLAYER.md` (card states and pack order). The dates it reads are set as
 * in `backend/docs/DATA.md` section 5. Days are local calendar days as UTC-midnight Dates, the form resolveActivityDate
 * returns. When the pack has room for more than one card, its first place goes to the oldest new card; the other places
 * are filled from these groups, in this order: forgotten, due, more new cards, the rest.
 */

import type { AnsweredMemoryState } from './memory-state.js';

/** What the order reads from a card of the scope. */
export interface PlayerOrderCard {
    id: string;
    memoryState: 'new' | AnsweredMemoryState;
    recalledSince: Date | null;
    lastRevisedOn: Date | null;
    nextOn: Date | null;
    createdAt: Date;
}

/** Returns a shuffled copy of the items (Fisher–Yates). */
export function shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];

    for (let index = copy.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        const current = copy[index]!;
        copy[index] = copy[swapIndex]!;
        copy[swapIndex] = current;
    }

    return copy;
}

/** Earlier nextOn first; a card without nextOn goes last. */
function compareNextOn(a: PlayerOrderCard, b: PlayerOrderCard): number {
    if (a.nextOn === null || b.nextOn === null) {
        return Number(a.nextOn === null) - Number(b.nextOn === null);
    }

    return a.nextOn.getTime() - b.nextOn.getTime();
}

function compareCreatedAt(a: PlayerOrderCard, b: PlayerOrderCard): number {
    return a.createdAt.getTime() - b.createdAt.getTime();
}

/**
 * The ids of one pack, in pick order (the service shuffles them). Returns min(limit, cards.length) distinct ids. Cards are
 * shuffled before each stable sort, so cards with equal dates come out in random order.
 */
export function pickPack(cards: readonly PlayerOrderCard[], today: Date, limit: number): string[] {
    const todayTime = today.getTime();
    const shuffled = shuffle(cards);
    const newCards = shuffled.filter((card) => card.memoryState === 'new').sort(compareCreatedAt);

    const forgotten: PlayerOrderCard[] = [];
    const due: PlayerOrderCard[] = [];
    const rest: PlayerOrderCard[] = [];
    for (const card of shuffled) {
        if (card.memoryState === 'new') {
            continue;
        }
        if (card.recalledSince === null && card.lastRevisedOn !== null && card.lastRevisedOn.getTime() < todayTime) {
            forgotten.push(card);
        } else if (card.nextOn !== null && card.nextOn.getTime() <= todayTime) {
            due.push(card);
        } else {
            rest.push(card);
        }
    }

    forgotten.sort(compareNextOn);
    due.sort(compareNextOn);
    rest.sort(compareNextOn);

    const places = Math.max(0, Math.min(limit, cards.length));
    const reserved = limit > 1 ? newCards.slice(0, 1) : [];
    const filled = [...forgotten, ...due, ...newCards.slice(reserved.length), ...rest].slice(
        0,
        places - reserved.length,
    );

    return [...reserved, ...filled].map((card) => card.id);
}
