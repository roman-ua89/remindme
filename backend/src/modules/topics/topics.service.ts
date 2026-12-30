import type { AuthUser } from '../../middleware/auth.js';
import type { PaginationQuery } from '@remindme/contracts/common/pagination';
import type { EntityMarker, EntityVisibility, MemoryCounts } from '@remindme/contracts/entities';
import type { CreateTopicInput, Topic, TopicListPage, UpdateTopicInput } from '@remindme/contracts/topics';

import { findTopicMarkers } from '../../lib/entity-markers.js';
import { findTopicExcludedCounts } from '../../lib/entity-visibility.js';
import { conflict } from '../../lib/errors.js';
import { emptyMemoryCounts, findTopicMemoryCounts } from '../../lib/memory-counts.js';
import { getCategoryForUser } from '../../lib/ownership.js';
import { getPaginationSkip, toPaginatedResponse } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';

function toTopicDto(
    topic: { id: string; name: string; categoryId: string },
    entityCount: number,
    markers: EntityMarker[],
    excludedCount: number,
    memory: MemoryCounts,
): Topic {
    return {
        id: topic.id,
        name: topic.name,
        categoryId: topic.categoryId,
        entityCount,
        memory,
        markers,
        visibility: entityCount > 0 && excludedCount === entityCount ? 'excluded' : 'included',
        hasExcludedEntities: excludedCount > 0,
    };
}

async function getMarkersByTopicIds(topicIds: string[]): Promise<Map<string, EntityMarker[]>> {
    const rows = await findTopicMarkers({ topicId: { in: topicIds } });

    const markersByTopic = new Map<string, EntityMarker[]>();
    for (const { topicId, marker } of rows) {
        const markers = markersByTopic.get(topicId) ?? [];
        markers.push(marker);
        markersByTopic.set(topicId, markers);
    }

    return markersByTopic;
}

async function getTopicMarkers(topicId: string): Promise<EntityMarker[]> {
    const markersByTopic = await getMarkersByTopicIds([topicId]);
    return markersByTopic.get(topicId) ?? [];
}

async function getExcludedCountsByTopicIds(topicIds: string[]): Promise<Map<string, number>> {
    const rows = await findTopicExcludedCounts({ topicId: { in: topicIds } });
    return new Map(rows.map((row): [string, number] => [row.topicId, row.excludedCount]));
}

async function getTopicExcludedCount(topicId: string): Promise<number> {
    const excludedByTopic = await getExcludedCountsByTopicIds([topicId]);
    return excludedByTopic.get(topicId) ?? 0;
}

async function getTopicMemory(topicId: string): Promise<MemoryCounts> {
    const memoryByTopic = await findTopicMemoryCounts({ topicId });
    return memoryByTopic.get(topicId) ?? emptyMemoryCounts();
}

async function loadTopicDto(topic: { id: string; name: string; categoryId: string }): Promise<Topic> {
    const [entityCount, markers, excludedCount, memory] = await Promise.all([
        prisma.entity.count({
            where: { topicId: topic.id },
        }),
        getTopicMarkers(topic.id),
        getTopicExcludedCount(topic.id),
        getTopicMemory(topic.id),
    ]);

    return toTopicDto(topic, entityCount, markers, excludedCount, memory);
}

export async function listTopics(
    user: AuthUser,
    categoryId: string,
    pagination: PaginationQuery,
): Promise<TopicListPage> {
    await getCategoryForUser(categoryId, user);

    const where = { categoryId };
    const [totalItems, topics] = await Promise.all([
        prisma.topic.count({ where }),
        prisma.topic.findMany({
            where,
            orderBy: { position: 'desc' },
            skip: getPaginationSkip(pagination),
            take: pagination.pageSize,
            include: {
                _count: { select: { entities: true } },
            },
        }),
    ]);

    const topicIds = topics.map((topic) => topic.id);
    const markersByTopic = await getMarkersByTopicIds(topicIds);
    const excludedByTopic = await getExcludedCountsByTopicIds(topicIds);
    const memoryByTopic = await findTopicMemoryCounts({ topicId: { in: topicIds } });

    return toPaginatedResponse(
        topics.map((topic) =>
            toTopicDto(
                topic,
                topic._count.entities,
                markersByTopic.get(topic.id) ?? [],
                excludedByTopic.get(topic.id) ?? 0,
                memoryByTopic.get(topic.id) ?? emptyMemoryCounts(),
            ),
        ),
        totalItems,
        pagination,
    );
}

export async function getTopic(user: AuthUser, categoryId: string, topicId: string): Promise<Topic> {
    const { getTopicForUser } = await import('../../lib/ownership.js');
    const topic = await getTopicForUser(categoryId, topicId, user);

    return loadTopicDto(topic);
}

export async function createTopic(user: AuthUser, categoryId: string, input: CreateTopicInput): Promise<Topic> {
    await getCategoryForUser(categoryId, user);

    const maxPosition = await prisma.topic.aggregate({
        where: { categoryId },
        _max: { position: true },
    });

    const position = (maxPosition._max.position ?? -1) + 1;

    const topic = await prisma.topic.create({
        data: {
            categoryId,
            name: input.name,
            position,
        },
    });

    return toTopicDto(topic, 0, [], 0, emptyMemoryCounts());
}

export async function updateTopic(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    input: UpdateTopicInput,
): Promise<Topic> {
    const { getTopicForUser } = await import('../../lib/ownership.js');
    await getTopicForUser(categoryId, topicId, user);

    const topic = await prisma.topic.update({
        where: { id: topicId },
        data: { name: input.name },
        include: {
            _count: { select: { entities: true } },
        },
    });

    return toTopicDto(
        topic,
        topic._count.entities,
        await getTopicMarkers(topic.id),
        await getTopicExcludedCount(topic.id),
        await getTopicMemory(topic.id),
    );
}

/** Sets visibility on every card of the topic; the topic's own visibility is derived from its cards. */
export async function setTopicVisibility(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    visibility: EntityVisibility,
): Promise<Topic> {
    const { getTopicForUser } = await import('../../lib/ownership.js');
    const topic = await getTopicForUser(categoryId, topicId, user);

    await prisma.entity.updateMany({
        where: { topicId },
        data: { visibility },
    });

    return loadTopicDto(topic);
}

export async function deleteTopic(user: AuthUser, categoryId: string, topicId: string): Promise<void> {
    const { getTopicForUser } = await import('../../lib/ownership.js');
    await getTopicForUser(categoryId, topicId, user);

    const entityCount = await prisma.entity.count({
        where: { topicId },
    });

    if (entityCount > 0) {
        throw conflict('Cannot delete a topic that contains cards');
    }

    await prisma.topic.delete({ where: { id: topicId } });
}
