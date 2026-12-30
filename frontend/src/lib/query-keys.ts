import type { ListSearchQuery, PaginationQuery } from '@remindme/contracts/common/pagination';
import type { AdminFeedbackListQuery } from '@remindme/contracts/feedback';

export const queryKeys = {
    auth: {
        currentUser: ['auth', 'current-user'] as const,
    },
    categories: {
        all: ['categories'] as const,
        list: (pagination: PaginationQuery) => ['categories', 'list', pagination] as const,
        detail: (id: string) => ['categories', id] as const,
    },
    topics: {
        all: (categoryId: string) => ['categories', categoryId, 'topics'] as const,
        list: (categoryId: string, pagination: PaginationQuery) => ['categories', categoryId, 'topics', 'list', pagination] as const,
        detail: (categoryId: string, topicId: string) => ['categories', categoryId, 'topics', topicId] as const,
    },
    entities: {
        all: (categoryId: string, topicId: string) => ['categories', categoryId, 'topics', topicId, 'entities'] as const,
        list: (categoryId: string, topicId: string, query: ListSearchQuery) =>
            ['categories', categoryId, 'topics', topicId, 'entities', 'list', query] as const,
        detail: (categoryId: string, topicId: string, entityId: string) =>
            ['categories', categoryId, 'topics', topicId, 'entities', entityId] as const,
        /** GET /entities/first: where the first card goes. Read fresh on every visit to /cards/new. */
        firstTarget: ['entities', 'first', 'target'] as const,
    },
    activity: {
        all: ['activity'] as const,
        daily: (month: string) => ['activity', 'daily', month] as const,
        today: ['activity', 'today'] as const,
        score: ['activity', 'score'] as const,
    },
    stats: {
        all: ['stats'] as const,
        library: ['stats', 'library'] as const,
    },
    admin: {
        overview: ['admin', 'overview'] as const,
        feedback: {
            /** Every list page shares this prefix, so invalidating it refetches all of them. */
            lists: ['admin', 'feedback', 'list'] as const,
            list: (query: AdminFeedbackListQuery) => ['admin', 'feedback', 'list', query] as const,
            detail: (id: string) => ['admin', 'feedback', 'detail', id] as const,
            unreadCount: ['admin', 'feedback', 'unread-count'] as const,
        },
    },
    player: {
        all: ['player'] as const,
        batch: (scopeKey: string) => ['player', 'batch', scopeKey] as const,
    },
} as const;
