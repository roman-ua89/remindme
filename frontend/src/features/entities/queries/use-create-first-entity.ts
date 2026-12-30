import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { createFirstEntity } from '@/features/entities/api';
import type { CreateFirstEntityInput } from '@/features/entities/types';
import { refreshAfterEntityCreated } from '@/features/entities/utils/refresh-after-entity-created';
import { toastApiError } from '@/lib/auth';

export function useCreateFirstEntity() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: (payload: CreateFirstEntityInput) => createFirstEntity(payload),
        onSuccess: ({ categoryId, topicId }) => {
            refreshAfterEntityCreated(queryClient, categoryId, topicId);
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
