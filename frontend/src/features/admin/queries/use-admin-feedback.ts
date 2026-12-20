import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getAdminFeedback } from '@/features/admin/api';
import { queryKeys } from '@/lib/query-keys';

/**
 * One message. Opening it marks it read on the server, so the list and the unread count are refetched after each open.
 * Every GET marks the message read, so this query must not refetch on its own (window focus, reconnect): that would undo
 * a "Mark as unread". The toggle updates it from the PATCH response instead.
 */
export function useAdminFeedback(id: string) {
    const queryClient = useQueryClient();

    return useQuery({
        queryKey: queryKeys.admin.feedback.detail(id),
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        queryFn: async () => {
            const feedback = await getAdminFeedback(id);
            // Only the list and count keys are invalidated: invalidating this message's own key would open it again, in a loop.
            void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.lists });
            void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.unreadCount });
            return feedback;
        },
    });
}
