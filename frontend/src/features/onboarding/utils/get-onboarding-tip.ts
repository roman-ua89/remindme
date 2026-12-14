import type { LibraryStatsResponse } from '@/features/stats/types';

export type OnboardingTip = 1 | 2;

export interface OnboardingTipFlags {
    tip1Dismissed: boolean;
    tip2Dismissed: boolean;
}

/**
 * Which first-run tip to show, or null.
 * Tip 1 while the library is empty; Tip 2 once it has an entity and the Player has never been opened.
 * A tip the user pressed "Got it" on stays hidden.
 */
export function getOnboardingTip(stats: LibraryStatsResponse | undefined, flags: OnboardingTipFlags): OnboardingTip | null {
    if (!stats) return null;

    if (stats.entitiesCount === 0) {
        return flags.tip1Dismissed ? null : 1;
    }

    if (stats.playerOpened) return null;

    return flags.tip2Dismissed ? null : 2;
}
