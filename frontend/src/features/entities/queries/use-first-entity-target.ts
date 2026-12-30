import { useQuery } from '@tanstack/react-query';

import { getFirstEntityTarget } from '@/features/entities/api';
import { queryKeys } from '@/lib/query-keys';

/**
 * Where the first card goes. Fetched every time /cards/new opens: no cached copy is kept or shown,
 * because a target read earlier (before the user had a topic) may no longer be right.
 */
export function useFirstEntityTarget() {
    return useQuery({
        queryKey: queryKeys.entities.firstTarget,
        queryFn: getFirstEntityTarget,
        staleTime: 0,
        gcTime: 0,
    });
}
