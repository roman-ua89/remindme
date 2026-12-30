import type { QueryClient } from '@tanstack/react-query';

import type { LibraryStatsResponse } from '@/features/stats/types';
import { queryKeys } from '@/lib/query-keys';

/** Refreshes the caches a new card touches. Shared by the topic-scoped create and the first-card create. */
export function refreshAfterEntityCreated(queryClient: QueryClient, categoryId: string, topicId: string) {
    // Bump the cached count and first-card flag first, so the page we navigate to doesn't show Tip 1 until the refetch lands.
    queryClient.setQueryData<LibraryStatsResponse>(
        queryKeys.stats.library,
        (old) => old && { ...old, entitiesCount: old.entitiesCount + 1, firstEntityCreated: true },
    );
    queryClient.invalidateQueries({
        queryKey: queryKeys.entities.all(categoryId, topicId),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.topics.detail(categoryId, topicId),
    });
    queryClient.invalidateQueries({
        queryKey: queryKeys.categories.all,
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.stats.library });
}
