import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '../../middleware/auth.js';
import { getLibraryStats } from './stats.service.js';

const mocks = vi.hoisted(() => ({
    countCategories: vi.fn(),
    countTopics: vi.fn(),
    countEntities: vi.fn(),
    findOwner: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => ({
    prisma: {
        category: { count: mocks.countCategories },
        topic: { count: mocks.countTopics },
        entity: { count: mocks.countEntities },
        user: { findUniqueOrThrow: mocks.findOwner },
    },
}));

const USER = { id: 'user-1' } as AuthUser;

/** Counts are 0 unless given; the user row holds the two onboarding timestamps (null = not yet). */
function givenLibrary(
    owner: { firstEntityCreatedAt?: Date | null; playerOpenedAt?: Date | null },
    counts: { categories?: number; topics?: number; entities?: number; included?: number } = {},
) {
    mocks.countCategories.mockResolvedValue(counts.categories ?? 0);
    mocks.countTopics.mockResolvedValue(counts.topics ?? 0);
    // Both card counts use this mock; the where clause tells them apart (visibility 'included' or not).
    mocks.countEntities.mockImplementation(({ where }: { where: { visibility?: string } }) => {
        const count = where.visibility === 'included' ? counts.included : counts.entities;
        return Promise.resolve(count ?? 0);
    });
    mocks.findOwner.mockResolvedValue({
        firstEntityCreatedAt: owner.firstEntityCreatedAt ?? null,
        playerOpenedAt: owner.playerOpenedAt ?? null,
    });
}

afterEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
});

describe('getLibraryStats', () => {
    it('reports firstEntityCreated and playerOpened false when neither timestamp is set', async () => {
        givenLibrary({});

        const stats = await getLibraryStats(USER);

        expect(stats.firstEntityCreated).toBe(false);
        expect(stats.playerOpened).toBe(false);
    });

    it('reports firstEntityCreated true when firstEntityCreatedAt is set', async () => {
        givenLibrary({ firstEntityCreatedAt: new Date('2026-12-01T10:00:00Z') });

        const stats = await getLibraryStats(USER);

        expect(stats.firstEntityCreated).toBe(true);
        expect(stats.playerOpened).toBe(false);
    });

    it('keeps firstEntityCreated true after the library is emptied', async () => {
        givenLibrary(
            { firstEntityCreatedAt: new Date('2026-12-01T10:00:00Z') },
            { entities: 0, topics: 0, categories: 0 },
        );

        const stats = await getLibraryStats(USER);

        expect(stats.firstEntityCreated).toBe(true);
        expect(stats.entitiesCount).toBe(0);
    });

    it('reports playerOpened true when playerOpenedAt is set', async () => {
        givenLibrary({
            firstEntityCreatedAt: new Date('2026-12-01T10:00:00Z'),
            playerOpenedAt: new Date('2026-12-02T09:00:00Z'),
        });

        const stats = await getLibraryStats(USER);

        expect(stats.playerOpened).toBe(true);
    });

    it('returns the library counts next to the flags', async () => {
        givenLibrary(
            { playerOpenedAt: new Date('2026-12-02T09:00:00Z') },
            { categories: 2, topics: 3, entities: 4, included: 3 },
        );

        const stats = await getLibraryStats(USER);

        expect(stats).toEqual({
            categoriesCount: 2,
            topicsCount: 3,
            entitiesCount: 4,
            includedEntitiesCount: 3,
            firstEntityCreated: false,
            playerOpened: true,
        });
    });

    it('counts all cards in entitiesCount and only the included ones in includedEntitiesCount', async () => {
        givenLibrary({}, { entities: 5, included: 3 });

        const stats = await getLibraryStats(USER);

        expect(stats.entitiesCount).toBe(5);
        expect(stats.includedEntitiesCount).toBe(3);
    });

    it('leaves hidden cards out of includedEntitiesCount', async () => {
        givenLibrary({}, { entities: 2, included: 0 });

        const stats = await getLibraryStats(USER);

        expect(stats.entitiesCount).toBe(2);
        expect(stats.includedEntitiesCount).toBe(0);
    });

    it('scopes both card counts to the current user and adds visibility only to the included count', async () => {
        givenLibrary({}, { entities: 5, included: 3 });

        await getLibraryStats(USER);

        expect(mocks.countEntities).toHaveBeenCalledTimes(2);
        expect(mocks.countEntities).toHaveBeenCalledWith({
            where: { topic: { category: { userId: 'user-1' } } },
        });
        expect(mocks.countEntities).toHaveBeenCalledWith({
            where: { topic: { category: { userId: 'user-1' } }, visibility: 'included' },
        });
    });

    it('reads the flags from the current user row only', async () => {
        givenLibrary({});

        await getLibraryStats(USER);

        expect(mocks.findOwner).toHaveBeenCalledWith({
            where: { id: 'user-1' },
            select: { firstEntityCreatedAt: true, playerOpenedAt: true },
        });
    });
});
