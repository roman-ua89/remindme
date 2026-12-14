import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../middleware/auth.js';
import { getLibraryStats } from './stats.service.js';

const mocks = vi.hoisted(() => ({
    countCategories: vi.fn(),
    countTopics: vi.fn(),
    countEntities: vi.fn(),
    findPlayerActivity: vi.fn(),
    findRevisedEntity: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({
    prisma: {
        category: { count: mocks.countCategories },
        topic: { count: mocks.countTopics },
        entity: { count: mocks.countEntities, findFirst: mocks.findRevisedEntity },
        userDailyActivity: { findFirst: mocks.findPlayerActivity },
    },
}));

const USER = { id: 'user-1' } as AuthUser;

/** Counts are 0; the two "Player opened" lookups return the given rows (or null when not given). */
function givenLibrary(found: { dailyActivity?: { userId: string }; revisedEntity?: { id: string } }) {
    mocks.countCategories.mockResolvedValue(0);
    mocks.countTopics.mockResolvedValue(0);
    mocks.countEntities.mockResolvedValue(0);
    mocks.findPlayerActivity.mockResolvedValue(found.dailyActivity ?? null);
    mocks.findRevisedEntity.mockResolvedValue(found.revisedEntity ?? null);
}

afterEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
});

describe('getLibraryStats', () => {
    it('reports playerOpened false when neither the daily activity nor the entity lookup finds a row', async () => {
        givenLibrary({});

        const stats = await getLibraryStats(USER);

        expect(stats.playerOpened).toBe(false);
    });

    it('reports playerOpened true when only a daily activity row is found', async () => {
        givenLibrary({ dailyActivity: { userId: 'user-1' } });

        const stats = await getLibraryStats(USER);

        expect(stats.playerOpened).toBe(true);
    });

    it('reports playerOpened true when only a revised or skipped entity is found', async () => {
        givenLibrary({ revisedEntity: { id: 'entity-1' } });

        const stats = await getLibraryStats(USER);

        expect(stats.playerOpened).toBe(true);
    });

    it('looks up both Player signals for the current user only', async () => {
        givenLibrary({});

        await getLibraryStats(USER);

        expect(mocks.findPlayerActivity).toHaveBeenCalledWith({
            where: {
                userId: 'user-1',
                OR: [{ playerSeconds: { gt: 0 } }, { revisedCount: { gt: 0 } }, { skippedCount: { gt: 0 } }],
            },
            select: { userId: true },
        });
        expect(mocks.findRevisedEntity).toHaveBeenCalledWith({
            where: {
                topic: { category: { userId: 'user-1' } },
                OR: [{ revisedCount: { gt: 0 } }, { skippedCount: { gt: 0 } }],
            },
            select: { id: true },
        });
    });
});
