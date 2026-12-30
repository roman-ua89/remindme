import type { MemoryCounts } from '@remindme/contracts/entities';
import type { Prisma } from '@prisma/client';

import { prisma } from './prisma.js';

export function emptyMemoryCounts(): MemoryCounts {
    return { new: 0, learning: 0, memorized: 0 };
}

/** Adds `counts` into `total`, in place. */
export function addMemoryCounts(total: MemoryCounts, counts: MemoryCounts): void {
    total.new += counts.new;
    total.learning += counts.learning;
    total.memorized += counts.memorized;
}

/** Included card counts per topic and memory state, from one groupBy; topics without included cards are absent. */
export async function findTopicMemoryCounts(where: Prisma.EntityWhereInput): Promise<Map<string, MemoryCounts>> {
    const rows = await prisma.entity.groupBy({
        by: ['topicId', 'memoryState'],
        where: { ...where, visibility: 'included' },
        _count: { _all: true },
    });

    const countsByTopic = new Map<string, MemoryCounts>();
    for (const row of rows) {
        const counts = countsByTopic.get(row.topicId) ?? emptyMemoryCounts();
        counts[row.memoryState] = row._count._all;
        countsByTopic.set(row.topicId, counts);
    }

    return countsByTopic;
}

/** Included card counts per memory state for all cards matching `where`. */
export async function findMemoryCounts(where: Prisma.EntityWhereInput): Promise<MemoryCounts> {
    const rows = await prisma.entity.groupBy({
        by: ['memoryState'],
        where: { ...where, visibility: 'included' },
        _count: { _all: true },
    });

    const counts = emptyMemoryCounts();
    for (const row of rows) {
        counts[row.memoryState] = row._count._all;
    }

    return counts;
}
