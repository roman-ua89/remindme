import { useMutation, useQueryClient } from '@tanstack/react-query';

import { deleteEntity } from '@/features/entities/api';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

type DeleteEntityVariables = {
    entityId: string;
};

export function useDeleteEntity(categoryId: string, topicId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ entityId }: DeleteEntityVariables) => deleteEntity(categoryId, topicId, entityId),
        onSuccess: () => {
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
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
