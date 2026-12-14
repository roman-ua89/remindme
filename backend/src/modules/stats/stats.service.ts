import type { LibraryStatsResponse } from '@remindme/contracts/stats';

import type { AuthUser } from '../../middleware/auth.js';
import { prisma } from '../../lib/prisma.js';

/** Live counts (all indexed); deletes of non-empty categories/topics are blocked, so there are no cascades to track. */
export async function getLibraryStats(user: AuthUser): Promise<LibraryStatsResponse> {
    const [categoriesCount, topicsCount, entitiesCount, playerActivity, revisedEntity] = await Promise.all([
        prisma.category.count({ where: { userId: user.id } }),
        prisma.topic.count({ where: { category: { userId: user.id } } }),
        prisma.entity.count({ where: { topic: { category: { userId: user.id } } } }),
        prisma.userDailyActivity.findFirst({
            where: {
                userId: user.id,
                OR: [{ playerSeconds: { gt: 0 } }, { revisedCount: { gt: 0 } }, { skippedCount: { gt: 0 } }],
            },
            select: { userId: true },
        }),
        prisma.entity.findFirst({
            where: {
                topic: { category: { userId: user.id } },
                OR: [{ revisedCount: { gt: 0 } }, { skippedCount: { gt: 0 } }],
            },
            select: { id: true },
        }),
    ]);

    const playerOpened = playerActivity !== null || revisedEntity !== null;

    return { categoriesCount, topicsCount, entitiesCount, playerOpened };
}
