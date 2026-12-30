import { useMutation, useQueryClient } from '@tanstack/react-query';

import { markEntityDone } from '@/features/player/api';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

type MarkDoneVariables = {
    categoryId: string;
    topicId: string;
    entityId: string;
};

export function useMarkDone() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ categoryId, topicId, entityId }: MarkDoneVariables) => markEntityDone(categoryId, topicId, entityId),
        onSuccess: (_data, { categoryId, topicId }) => {
            queryClient.invalidateQueries({
                queryKey: queryKeys.entities.all(categoryId, topicId),
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.topics.detail(categoryId, topicId),
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.topics.all(categoryId),
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.categories.all,
            });
            queryClient.invalidateQueries({
                queryKey: queryKeys.activity.all,
            });
            // Marks the Home stats stale without refetching them here: Home reads them fresh on its next visit.
            queryClient.invalidateQueries({
                queryKey: queryKeys.stats.library,
                refetchType: 'none',
            });
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
