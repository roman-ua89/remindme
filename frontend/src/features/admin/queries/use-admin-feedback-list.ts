import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { getAdminFeedbackList } from '@/features/admin/api';
import type { AdminFeedbackListQuery } from '@/features/admin/types';
import { queryKeys } from '@/lib/query-keys';

/** One page of the feedback list. The previous page stays on screen while the next one loads. */
export function useAdminFeedbackList(query: AdminFeedbackListQuery) {
    return useQuery({
        queryKey: queryKeys.admin.feedback.list(query),
        queryFn: () => getAdminFeedbackList(query),
        placeholderData: keepPreviousData,
    });
}
