import type { PlayerBatchItem } from '@remindme/contracts/player';

export type { PlayerBatchItem, PlayerApiScope, PlayerBatchRequest, PlayerBatchResponse } from '@remindme/contracts/player';

export type PlayerCategoryScope = {
    type: 'category';
    categoryId: string;
};

export type PlayerTopicScope = {
    type: 'topic';
    topicId: string;
};

export type PlayerEntityScope = {
    type: 'entity';
    entityId: string;
    preview?: boolean;
};

/** Every included card of the signed-in user (`/player?scope=all`). */
export type PlayerAllScope = {
    type: 'all';
};

export type PlayerScope = PlayerCategoryScope | PlayerTopicScope | PlayerEntityScope | PlayerAllScope;

export type PlayerSessionStatus = 'loading' | 'playing' | 'batchComplete' | 'depleted' | 'error';

export type PlayerSessionState = {
    queue: PlayerBatchItem[];
    shownEntityIds: string[];
    batchTotal: number;
    completedInBatch: number;
    /** Cards answered "I remember" (done) in this pack; the rest of completedInBatch were skipped. */
    rememberedInBatch: number;
    status: PlayerSessionStatus;
    /** The head card's answer is open; a recall-mode card with blocks hides them until then. Reset for every new card. */
    isAnswerShown: boolean;
};

export type PlayerBatchProgress = {
    completedInBatch: number;
    batchTotal: number;
    remainingInBatch: number;
    value: number;
};
