import { useMutation, useQueryClient } from '@tanstack/react-query';

import { setAdminFeedbackRead } from '@/features/admin/api';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

/** Marks a message read or unread. The message and the list counts are refreshed from the response. */
export function useSetAdminFeedbackRead() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ id, read }: { id: string; read: boolean }) => setAdminFeedbackRead(id, { read }),
        onSuccess: (feedback) => {
            queryClient.setQueryData(queryKeys.admin.feedback.detail(feedback.id), feedback);
            void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.lists });
            void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.unreadCount });
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
