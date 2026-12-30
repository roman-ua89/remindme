import type { LibraryStatsResponse } from '@remindme/contracts/stats';

import type { AuthUser } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';

/**
 * Live counts (all indexed); deletes of non-empty categories/topics are blocked, so there are no cascades to track.
 * The onboarding flags are timestamps on the user row, set once (createEntity, POST /player/opened).
 */
export async function getLibraryStats(user: AuthUser): Promise<LibraryStatsResponse> {
    const ownedEntities = { topic: { category: { userId: user.id } } };
    const [categoriesCount, topicsCount, entitiesCount, includedEntitiesCount, owner] = await Promise.all([
        prisma.category.count({ where: { userId: user.id } }),
        prisma.topic.count({ where: { category: { userId: user.id } } }),
        prisma.entity.count({ where: ownedEntities }),
        prisma.entity.count({ where: { ...ownedEntities, visibility: 'included' } }),
        prisma.user.findUniqueOrThrow({
            where: { id: user.id },
            select: { firstEntityCreatedAt: true, playerOpenedAt: true },
        }),
    ]);

    return {
        categoriesCount,
        topicsCount,
        entitiesCount,
        includedEntitiesCount,
        firstEntityCreated: owner.firstEntityCreatedAt !== null,
        playerOpened: owner.playerOpenedAt !== null,
    };
}
