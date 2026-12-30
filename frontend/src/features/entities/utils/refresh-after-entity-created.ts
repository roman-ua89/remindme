import type { QueryClient } from '@tanstack/react-query';

import type { LibraryStatsResponse } from '@/features/stats/types';
import { queryKeys } from '@/lib/query-keys';

/** Refreshes the caches a new card touches. Shared by the topic-scoped create and the first-card create. */
export function refreshAfterEntityCreated(queryClient: QueryClient, categoryId: string, topicId: string) {
    // Bump the cached counts and first-card flag first, so the page we navigate to doesn't show Tip 1 until the refetch lands.
    // A new card is included (the default), so it counts in both totals.
    queryClient.setQueryData<LibraryStatsResponse>(queryKeys.stats.library, (old) => {
        if (!old) return old;
        return {
            ...old,
            entitiesCount: old.entitiesCount + 1,
            includedEntitiesCount: old.includedEntitiesCount + 1,
            memory: { ...old.memory, new: old.memory.new + 1 },
            firstEntityCreated: true,
        };
    });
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
