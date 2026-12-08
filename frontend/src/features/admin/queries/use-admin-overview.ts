import { useQuery } from '@tanstack/react-query';

import { getAdminOverview } from '@/features/admin/api';
import { queryKeys } from '@/lib/query-keys';

const FIVE_MINUTES_MS = 5 * 60 * 1000;

/** Fresh for five minutes; the card's Refresh button calls `refetch()` to recompute now. */
export function useAdminOverview() {
    return useQuery({
        queryKey: queryKeys.admin.overview,
        queryFn: getAdminOverview,
        staleTime: FIVE_MINUTES_MS,
    });
}
