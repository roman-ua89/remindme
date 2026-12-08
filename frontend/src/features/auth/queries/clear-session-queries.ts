import type { QueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query-keys';

const isCurrentUserKey = (queryKey: readonly unknown[]) =>
    queryKey.length === queryKeys.auth.currentUser.length && queryKey.every((part, index) => part === queryKeys.auth.currentUser[index]);

/**
 * After a logout, an account deletion, or before another account signs in on this tab: the tab re-renders as a guest,
 * and every cached query of the old account (library, entities, stats, activity, Player packs) is dropped.
 */
export function clearSessionQueries(queryClient: QueryClient) {
    // Set to null (guest) rather than remove: mounted components re-render logged out without a refetch or a pending state.
    queryClient.setQueryData(queryKeys.auth.currentUser, null);
    // Every other query key holds the old account's data; none may be shown to the next account on this tab.
    queryClient.removeQueries({ predicate: (query) => !isCurrentUserKey(query.queryKey) });
}
