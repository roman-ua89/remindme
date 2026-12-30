import { useQuery } from '@tanstack/react-query';

import { getLibraryStats } from '@/features/stats/api';
import { queryKeys } from '@/lib/query-keys';

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

interface UseLibraryStatsOptions {
    /** How long the stats count as fresh. Defaults to a day. */
    staleTime?: number;
    /** Refetch when the window regains focus. Omit it to keep the QueryClient default. */
    refetchOnWindowFocus?: boolean;
}

/** Fresh for a day by default; category/topic/card create & delete, card/topic visibility changes and the Player's Done/Skip (`refetchType: 'none'`) invalidate `queryKeys.stats.library` so the next visit refetches. */
export function useLibraryStats({ staleTime = ONE_DAY_MS, refetchOnWindowFocus }: UseLibraryStatsOptions = {}) {
    return useQuery({
        queryKey: queryKeys.stats.library,
        queryFn: getLibraryStats,
        staleTime,
        // An explicit `undefined` would replace the QueryClient default, so the key is set only when it is given.
        ...(refetchOnWindowFocus === undefined ? {} : { refetchOnWindowFocus }),
    });
}
