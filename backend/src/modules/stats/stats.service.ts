import type { LibraryStatsResponse } from '@remindme/contracts/stats';

import type { AuthUser } from '../../middleware/auth.js';
import { findMemoryCounts } from '../../lib/memory-counts.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Live counts (all indexed); deletes of non-empty categories/topics are blocked, so there are no cascades to track.
 * The included count is the sum of the included cards per memory state, so one grouped query covers both.
 * The onboarding flags are timestamps on the user row, set once (createEntity, POST /player/opened).
 */
export async function getLibraryStats(user: AuthUser): Promise<LibraryStatsResponse> {
    const ownedEntities = { topic: { category: { userId: user.id } } };
    const [categoriesCount, topicsCount, entitiesCount, memory, owner] = await Promise.all([
        prisma.category.count({ where: { userId: user.id } }),
        prisma.topic.count({ where: { category: { userId: user.id } } }),
        prisma.entity.count({ where: ownedEntities }),
        findMemoryCounts(ownedEntities),
        prisma.user.findUniqueOrThrow({
            where: { id: user.id },
            select: { firstEntityCreatedAt: true, playerOpenedAt: true },
        }),
    ]);

    return {
        categoriesCount,
        topicsCount,
        entitiesCount,
        includedEntitiesCount: memory.new + memory.learning + memory.memorized,
        memory,
        firstEntityCreated: owner.firstEntityCreatedAt !== null,
        playerOpened: owner.playerOpenedAt !== null,
    };
}
