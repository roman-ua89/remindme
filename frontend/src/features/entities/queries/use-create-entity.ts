import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { createEntity } from '@/features/entities/api';
import type { SaveEntityPayload } from '@/features/entities/types';
import type { LibraryStatsResponse } from '@/features/stats/types';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

export function useCreateEntity(categoryId: string, topicId: string) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: (payload: SaveEntityPayload) => createEntity(categoryId, topicId, payload),
        onSuccess: () => {
            // Bump the cached count and first-entity flag first, so the page we navigate to doesn't show Tip 1 until the refetch lands.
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
            navigate({
                to: '/categories/$categoryId/topics/$topicId',
                params: { categoryId, topicId },
            });
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
