import { useQuery } from '@tanstack/react-query';

import { getAdminFeedbackUnreadCount } from '@/features/admin/api';
import { queryKeys } from '@/lib/query-keys';

/** Unread messages, for the Feedback nav badge. Disabled unless the caller is an admin, since the API refuses others. */
export function useAdminFeedbackUnreadCount({ enabled }: { enabled: boolean }) {
    return useQuery({
        queryKey: queryKeys.admin.feedback.unreadCount,
        queryFn: getAdminFeedbackUnreadCount,
        enabled,
    });
}
