import { useCallback, useSyncExternalStore } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import type { OnboardingTip } from '@/features/onboarding/utils/get-onboarding-tip';
import { getOnboardingTip } from '@/features/onboarding/utils/get-onboarding-tip';
import { dismissTip, isTipDismissed, subscribe } from '@/features/onboarding/utils/tip-flags';
import { useLibraryStats } from '@/features/stats/queries/use-library-stats';
import type { LibraryStatsResponse } from '@/features/stats/types';
import { queryKeys } from '@/lib/query-keys';

/** While onboarding is not finished, stats refresh often, so an entity or a Player visit elsewhere shows up soon. */
const ONBOARDING_STALE_TIME_MS = 30 * 1000;

/** Onboarding is finished once the library has an entity and the Player has been opened. */
function isOnboardingPending(stats: LibraryStatsResponse | undefined): boolean {
    return !stats || stats.entitiesCount === 0 || !stats.playerOpened;
}

/**
 * The first-run tip to show on this page (Tip 1 or Tip 2, or null) and the "Got it" action for it.
 * Call it for signed-in users only: it requests the library stats.
 */
export function useOnboarding() {
    const queryClient = useQueryClient();
    const userId = useCurrentUser().data?.id;

    // The stale time is needed before the query runs, so it comes from the cached stats (undefined on first load).
    const cachedStats = queryClient.getQueryData<LibraryStatsResponse>(queryKeys.stats.library);
    const isPending = isOnboardingPending(cachedStats);
    const { data, isSuccess } = useLibraryStats({
        staleTime: isPending ? ONBOARDING_STALE_TIME_MS : undefined,
        // The QueryClient turns focus refetches off; they stay on only while onboarding is pending.
        refetchOnWindowFocus: isPending,
    });

    const tip1Dismissed = useSyncExternalStore(subscribe, () => isTipDismissed(1, userId));
    const tip2Dismissed = useSyncExternalStore(subscribe, () => isTipDismissed(2, userId));

    // No tip while the stats load or after a failed request, so a finished user never sees a flash of Tip 1.
    const stats = isSuccess ? data : undefined;
    const tip: OnboardingTip | null = userId ? getOnboardingTip(stats, { tip1Dismissed, tip2Dismissed }) : null;

    const dismiss = useCallback(() => {
        if (tip && userId) dismissTip(tip, userId);
    }, [tip, userId]);

    return { tip, dismiss };
}
