import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { createEntity } from '@/features/entities/api';
import type { SaveEntityPayload } from '@/features/entities/types';
import { refreshAfterEntityCreated } from '@/features/entities/utils/refresh-after-entity-created';
import { toastApiError } from '@/lib/auth';

export function useCreateEntity(categoryId: string, topicId: string) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: (payload: SaveEntityPayload) => createEntity(categoryId, topicId, payload),
        onSuccess: () => {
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
