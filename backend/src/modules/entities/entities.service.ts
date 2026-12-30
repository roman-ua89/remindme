import type {
    CodeContentJson,
    CreateFirstEntityInput,
    Entity,
    EntityBlockResponse,
    EntityListItem,
    EntityListPage,
    EntityMarker,
    FirstEntityResponse,
    FirstEntityTargetResponse,
    LinkContentJson,
    ListBlockContentJson,
    SaveEntityInput,
    UpdateEntityInput,
} from '@remindme/contracts/entities';
import { MAX_ENTITY_BLOCKS } from '@remindme/contracts/entities';
import type { PlayerBatchItem } from '@remindme/contracts/player';
import type { ListSearchQuery } from '@remindme/contracts/common/pagination';
import type { BlockType, EntityBlock, EntityVisibility, Prisma } from '@prisma/client';

import type { AuthUser } from '../../middleware/auth.js';
import { getEntityByIdForUser, getEntityForUser, getTopicForUser } from '../../lib/ownership.js';
import {
    isAnsweredOnDay,
    recordDailyActivity,
    recordRecalledCard,
    resolveActivityDate,
} from '../../lib/daily-activity.js';
import { badRequest } from '../../lib/errors.js';
import { memoryAfterRecall, memoryAfterSkip } from '../../lib/memory-state.js';
import { mediaUrl } from '../../lib/media-url.js';
import { getPaginationSkip, toPaginatedResponse } from '../../lib/pagination.js';
import { textContainsFilter } from '../../lib/search.js';
import { prisma } from '../../lib/prisma.js';
import { deleteMediaAssetsIfUnreferenced } from '../media/media.service.js';

type BlockWithRows = EntityBlock & {
    listRows: Array<{
        id: string;
        position: number;
        leftValue: string;
        rightValue: string;
    }>;
    mediaAsset: { id: string; storageKey: string } | null;
};

function toEntityListItem(entity: {
    id: string;
    topicId: string;
    title: string;
    revisedCount: number;
    skippedCount: number;
    visibility: EntityVisibility;
    recallMode: boolean;
    marker: number | null;
    position: number;
    createdAt: Date;
    updatedAt: Date;
    editedAt: Date | null;
}): EntityListItem {
    return {
        id: entity.id,
        topicId: entity.topicId,
        title: entity.title,
        revisedCount: entity.revisedCount,
        skippedCount: entity.skippedCount,
        visibility: entity.visibility,
        recallMode: entity.recallMode,
        marker: entity.marker as EntityMarker | null,
        position: entity.position,
        createdAt: entity.createdAt.toISOString(),
        updatedAt: entity.updatedAt.toISOString(),
        editedAt: entity.editedAt?.toISOString() ?? null,
    };
}

function toCodeBlockContentJson(contentJson: unknown): CodeContentJson {
    const json = contentJson as Partial<CodeContentJson> | null | undefined;
    return {
        language: json?.language === 'typescript' ? 'typescript' : 'javascript',
        value: typeof json?.value === 'string' ? json.value : '',
        blurredByDefault: json?.blurredByDefault ?? false,
    };
}

function toListBlockContentJson(contentJson: unknown): ListBlockContentJson {
    const json = contentJson as Partial<ListBlockContentJson> | null | undefined;
    return {
        blurRightSideByDefault: json?.blurRightSideByDefault ?? false,
    };
}

function toLinkBlockContentJson(contentJson: unknown): LinkContentJson {
    const json = contentJson as Partial<LinkContentJson> | null | undefined;
    return {
        title: typeof json?.title === 'string' ? json.title : '',
        url: typeof json?.url === 'string' ? json.url : '',
    };
}

function toBlockResponse(block: BlockWithRows): EntityBlockResponse {
    switch (block.blockType) {
        case 'text':
            return {
                id: block.id,
                blockType: 'text',
                position: block.position,
                contentJson: (block.contentJson ?? {}) as Record<string, unknown>,
            };
        case 'code':
            return {
                id: block.id,
                blockType: 'code',
                position: block.position,
                contentJson: toCodeBlockContentJson(block.contentJson),
            };
        case 'image':
            return {
                id: block.id,
                blockType: 'image',
                position: block.position,
                mediaAssetId: block.mediaAssetId!,
                mediaUrl: block.mediaAsset ? mediaUrl(block.mediaAsset.storageKey) : undefined,
            };
        case 'list':
            return {
                id: block.id,
                blockType: 'list',
                position: block.position,
                contentJson: toListBlockContentJson(block.contentJson),
                rows: block.listRows.map((row) => ({
                    id: row.id,
                    position: row.position,
                    leftValue: row.leftValue,
                    rightValue: row.rightValue,
                })),
            };
        case 'link':
            return {
                id: block.id,
                blockType: 'link',
                position: block.position,
                contentJson: toLinkBlockContentJson(block.contentJson),
            };
        default:
            throw badRequest('Unsupported block type');
    }
}

const entityBlocksInclude = {
    blocks: {
        orderBy: { position: 'asc' as const },
        include: {
            listRows: { orderBy: { position: 'asc' as const } },
            mediaAsset: true,
        },
    },
};

async function loadEntityWithBlocks(entityId: string): Promise<Entity> {
    const entity = await prisma.entity.findUnique({
        where: { id: entityId },
        include: entityBlocksInclude,
    });

    if (!entity) {
        throw badRequest('Card not found');
    }

    return {
        ...toEntityListItem(entity),
        blocks: entity.blocks.map((block) => toBlockResponse(block as BlockWithRows)),
    };
}

export async function loadEntitiesWithCategory(entityIds: string[], activityDate: Date): Promise<PlayerBatchItem[]> {
    if (entityIds.length === 0) {
        return [];
    }

    const entities = await prisma.entity.findMany({
        where: { id: { in: entityIds } },
        include: {
            ...entityBlocksInclude,
            topic: {
                select: { categoryId: true, name: true, category: { select: { name: true } } },
            },
        },
    });

    const byId = new Map(entities.map((entity) => [entity.id, entity]));

    return entityIds.flatMap((id) => {
        const entity = byId.get(id);
        if (!entity) {
            return [];
        }

        return [
            {
                ...toEntityListItem(entity),
                categoryId: entity.topic.categoryId,
                categoryName: entity.topic.category.name,
                topicName: entity.topic.name,
                answeredToday: isAnsweredOnDay(entity.lastRevisedOn, activityDate),
                blocks: entity.blocks.map((block) => toBlockResponse(block as BlockWithRows)),
            },
        ];
    });
}

function validateBlocks(input: Pick<SaveEntityInput, 'blocks'>) {
    if (input.blocks.length > MAX_ENTITY_BLOCKS) {
        throw badRequest(`Maximum ${MAX_ENTITY_BLOCKS} blocks allowed`);
    }

    const positions = input.blocks.map((block) => block.position);
    if (new Set(positions).size !== positions.length) {
        throw badRequest('Block positions must be unique');
    }
}

async function replaceBlocks(tx: Prisma.TransactionClient, entityId: string, blocks: SaveEntityInput['blocks']) {
    await tx.listBlockRow.deleteMany({
        where: { block: { entityId } },
    });
    await tx.entityBlock.deleteMany({ where: { entityId } });

    for (const block of blocks) {
        const createdBlock = await tx.entityBlock.create({
            data: {
                entityId,
                blockType: block.blockType as BlockType,
                position: block.position,
                contentJson:
                    block.blockType === 'text' ||
                    block.blockType === 'code' ||
                    block.blockType === 'list' ||
                    block.blockType === 'link'
                        ? (block.contentJson as Prisma.InputJsonValue)
                        : undefined,
                mediaAssetId: block.blockType === 'image' ? block.mediaAssetId : undefined,
            },
        });

        if (block.blockType === 'list') {
            await tx.listBlockRow.createMany({
                data: block.rows.map((row, index) => ({
                    blockId: createdBlock.id,
                    position: index,
                    leftValue: row.leftValue,
                    rightValue: row.rightValue,
                })),
            });
        }
    }
}

export async function listEntities(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    query: ListSearchQuery,
): Promise<EntityListPage> {
    await getTopicForUser(categoryId, topicId, user);

    const where = { topicId, ...textContainsFilter('title', query.search) };
    const [totalItems, entities] = await Promise.all([
        prisma.entity.count({ where }),
        prisma.entity.findMany({
            where,
            orderBy: { position: 'desc' },
            skip: getPaginationSkip(query),
            take: query.pageSize,
        }),
    ]);

    return toPaginatedResponse(entities.map(toEntityListItem), totalItems, query);
}

export async function getEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
): Promise<Entity> {
    await getEntityForUser(categoryId, topicId, entityId, user);
    return loadEntityWithBlocks(entityId);
}

export async function getEntityById(user: AuthUser, entityId: string): Promise<Entity> {
    await getEntityByIdForUser(entityId, user);
    return loadEntityWithBlocks(entityId);
}

/**
 * New cards start at the lowest Player tier of their topic (or category if the topic has none),
 * so they are mixed into the next pack instead of being served alone until they catch up.
 */
async function getInitialScheduleCount(
    tx: Prisma.TransactionClient,
    categoryId: string,
    topicId: string,
): Promise<number> {
    const inTopic = await tx.entity.aggregate({
        where: { topicId, visibility: 'included' },
        _min: { scheduleCount: true },
    });
    if (inTopic._min.scheduleCount !== null) {
        return inTopic._min.scheduleCount;
    }

    const inCategory = await tx.entity.aggregate({
        where: { topic: { categoryId }, visibility: 'included' },
        _min: { scheduleCount: true },
    });
    return inCategory._min.scheduleCount ?? 0;
}

/**
 * Inserts a card with its blocks at the end of the topic and sets the sticky first-card flag. Runs inside the caller's
 * transaction, so createEntity and createFirstEntity save a card the same way.
 */
async function insertEntity(
    tx: Prisma.TransactionClient,
    categoryId: string,
    topicId: string,
    input: SaveEntityInput,
): Promise<string> {
    const maxPosition = await tx.entity.aggregate({
        where: { topicId },
        _max: { position: true },
    });
    const position = (maxPosition._max.position ?? -1) + 1;
    const scheduleCount = await getInitialScheduleCount(tx, categoryId, topicId);

    const created = await tx.entity.create({
        data: {
            topicId,
            title: input.title,
            recallMode: input.recallMode,
            position,
            scheduleCount,
        },
    });

    await replaceBlocks(tx, created.id, input.blocks);

    // Sticky onboarding flag: set on the first card ever, never cleared (not even when the library is emptied).
    await tx.user.updateMany({
        // The library owner, not the requester: an admin may add to someone else's topic.
        where: { categories: { some: { id: categoryId } }, firstEntityCreatedAt: null },
        data: { firstEntityCreatedAt: new Date() },
    });

    return created.id;
}

export async function createEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    input: SaveEntityInput,
): Promise<Entity> {
    await getTopicForUser(categoryId, topicId, user);
    validateBlocks(input);

    const entityId = await prisma.$transaction((tx) => insertEntity(tx, categoryId, topicId, input));

    return loadEntityWithBlocks(entityId);
}

/** The user's earliest topic across all their categories (createdAt, then id). Only the user's own rows count. */
function findEarliestTopic(db: Prisma.TransactionClient, userId: string) {
    return db.topic.findFirst({
        where: { category: { userId } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: { category: { select: { name: true } } },
    });
}

/** Where the first card will go: the user's earliest topic, or target null when the user has no topic. */
export async function getFirstEntityTarget(user: AuthUser): Promise<FirstEntityTargetResponse> {
    const topic = await findEarliestTopic(prisma, user.id);
    if (!topic) {
        return { target: null };
    }

    return {
        target: {
            categoryId: topic.categoryId,
            categoryName: topic.category.name,
            topicId: topic.id,
            topicName: topic.name,
        },
    };
}

/**
 * Creates the user's first card. With a topic already, the card goes into the earliest one and the sent names are
 * ignored; otherwise a new category and topic are created with the sent names, in one transaction.
 */
export async function createFirstEntity(user: AuthUser, input: CreateFirstEntityInput): Promise<FirstEntityResponse> {
    validateBlocks(input);

    const saved = await prisma.$transaction(async (tx) => {
        // Locks the user row, so a parallel first save waits here. Its topic lookup below then sees the topic that
        // the first save committed, instead of creating a second category.
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id}::uuid FOR UPDATE`;

        const earliest = await findEarliestTopic(tx, user.id);
        if (earliest) {
            const entityId = await insertEntity(tx, earliest.categoryId, earliest.id, input);
            return { categoryId: earliest.categoryId, entityId };
        }

        const maxCategory = await tx.category.aggregate({
            where: { userId: user.id },
            _max: { position: true },
        });
        const category = await tx.category.create({
            data: {
                userId: user.id,
                name: input.categoryName,
                position: (maxCategory._max.position ?? -1) + 1,
            },
        });
        // The category was just created, so its first topic is at position 0.
        const topic = await tx.topic.create({
            data: { categoryId: category.id, name: input.topicName, position: 0 },
        });
        const entityId = await insertEntity(tx, category.id, topic.id, input);
        return { categoryId: category.id, entityId };
    });

    const entity = await loadEntityWithBlocks(saved.entityId);
    return { ...entity, categoryId: saved.categoryId };
}

export async function updateEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
    input: UpdateEntityInput,
): Promise<Entity> {
    await getEntityForUser(categoryId, topicId, entityId, user);

    if (input.blocks) {
        validateBlocks({ blocks: input.blocks });
    }

    await prisma.$transaction(async (tx) => {
        await tx.entity.update({
            where: { id: entityId },
            data: {
                ...(input.title !== undefined ? { title: input.title } : {}),
                ...(input.recallMode !== undefined ? { recallMode: input.recallMode } : {}),
                ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
                editedAt: new Date(),
            },
        });

        if (input.blocks) {
            await replaceBlocks(tx, entityId, input.blocks);
        }
    });

    return loadEntityWithBlocks(entityId);
}

export async function deleteEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
): Promise<void> {
    await getEntityForUser(categoryId, topicId, entityId, user);

    const imageBlocks = await prisma.entityBlock.findMany({
        where: { entityId, mediaAssetId: { not: null } },
        select: { mediaAssetId: true },
    });
    const mediaAssetIds = [...new Set(imageBlocks.map((block) => block.mediaAssetId!))];

    await prisma.entity.delete({ where: { id: entityId } });

    await deleteMediaAssetsIfUnreferenced(mediaAssetIds);
}

/**
 * Matches the card only when it is not answered yet on the local day: never answered, or last answered on an earlier day.
 * Done and Skip both use it, so lastRevisedOn only ever moves forward.
 */
function notAnsweredOnDayWhere(entityId: string, activityDate: Date): Prisma.EntityWhereInput {
    return { id: entityId, OR: [{ lastRevisedOn: null }, { lastRevisedOn: { lt: activityDate } }] };
}

export async function reviseEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
    timeZone?: string,
): Promise<EntityListItem> {
    await getEntityForUser(categoryId, topicId, entityId, user);
    const activityDate = resolveActivityDate(timeZone);

    const entity = await prisma.$transaction(async (tx) => {
        // Only the first answer of the local day counts as recalled. This conditional update is the claim: a parallel
        // second press waits for the first commit, then finds lastRevisedOn already set to today and matches no row.
        const claim = await tx.entity.updateMany({
            where: notAnsweredOnDayWhere(entityId, activityDate),
            data: { lastRevisedOn: activityDate },
        });
        if (claim.count === 1) {
            // Read after the claim, in the same transaction: a card with no series starts one today.
            const { recalledSince } = await tx.entity.findUniqueOrThrow({
                where: { id: entityId },
                select: { recalledSince: true },
            });
            const seriesStart = recalledSince ?? activityDate;
            const memory = memoryAfterRecall(seriesStart, activityDate);
            await tx.entity.update({
                where: { id: entityId },
                data: { recalledSince: seriesStart, memoryState: memory.memoryState, nextOn: memory.nextOn },
            });
            await recordRecalledCard(tx, user.id, activityDate);
        }

        const updated = await tx.entity.update({
            where: { id: entityId },
            data: { revisedCount: { increment: 1 }, scheduleCount: { increment: 1 } },
        });
        await recordDailyActivity(tx, user.id, activityDate, 'revised');
        return updated;
    });

    return toEntityListItem(entity);
}

export async function skipEntity(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
    timeZone?: string,
): Promise<EntityListItem> {
    await getEntityForUser(categoryId, topicId, entityId, user);
    const activityDate = resolveActivityDate(timeZone);

    const entity = await prisma.$transaction(async (tx) => {
        // Skip ends the series and counts as answered today; the day's recalled cards (recalledCount) are never lowered.
        // The day moves forward only: a "Not yet" from an earlier timezone must not pull lastRevisedOn back, or the card
        // could give a second drop that day. So the claim is the same conditional update as reviseEntity's.
        await tx.entity.updateMany({
            where: notAnsweredOnDayWhere(entityId, activityDate),
            data: { lastRevisedOn: activityDate },
        });
        // Read after the claim, so an earlier timezone cannot move the due day back: it is the stored last answer + 1.
        const { lastRevisedOn } = await tx.entity.findUniqueOrThrow({
            where: { id: entityId },
            select: { lastRevisedOn: true },
        });
        const memory = memoryAfterSkip(lastRevisedOn ?? activityDate);
        const updated = await tx.entity.update({
            where: { id: entityId },
            data: {
                skippedCount: { increment: 1 },
                recalledSince: null,
                memoryState: memory.memoryState,
                nextOn: memory.nextOn,
            },
        });
        await recordDailyActivity(tx, user.id, activityDate, 'skipped');
        return updated;
    });

    return toEntityListItem(entity);
}

export { mediaUrl } from '../../lib/media-url.js';

export async function setEntityMarker(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
    marker: EntityMarker | null,
): Promise<EntityListItem> {
    await getEntityForUser(categoryId, topicId, entityId, user);

    const entity = await prisma.entity.update({
        where: { id: entityId },
        data: { marker },
    });

    return toEntityListItem(entity);
}

/** Only visibility is written here; editedAt stays reserved for Constructor saves. */
export async function setEntityVisibility(
    user: AuthUser,
    categoryId: string,
    topicId: string,
    entityId: string,
    visibility: EntityVisibility,
): Promise<EntityListItem> {
    await getEntityForUser(categoryId, topicId, entityId, user);

    const entity = await prisma.entity.update({
        where: { id: entityId },
        data: { visibility },
    });

    return toEntityListItem(entity);
}
