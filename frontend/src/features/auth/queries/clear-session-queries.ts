import type { QueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';

/** After a logout (or before another account signs in on this tab): the tab re-renders as a guest, and per-user caches are dropped. */
export function clearSessionQueries(queryClient: QueryClient) {
    // Set to null (guest) rather than remove: mounted components re-render logged out without a refetch or a pending state.
    queryClient.setQueryData(queryKeys.auth.currentUser, null);
    // Day-long staleTime caches are per user; drop them so the next login on this tab doesn't see them.
    queryClient.removeQueries({ queryKey: queryKeys.stats.all });
    queryClient.removeQueries({ queryKey: queryKeys.activity.all });
}
