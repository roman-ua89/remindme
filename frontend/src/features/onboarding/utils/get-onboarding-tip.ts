import type { LibraryStatsResponse } from '@/features/stats/types';

export type OnboardingTip = 1 | 2;

export interface OnboardingTipFlags {
    tip1Dismissed: boolean;
    tip2Dismissed: boolean;
}

/**
 * Which first-run tip to show, or null.
 * Tip 1 until the user has created a card once; it never comes back after that.
 * Tip 2 once the library has an included card and the Player has never been opened.
 * Hidden cards don't count: a Player with only hidden cards comes back empty, so there is nothing to point at.
 * A tip the user pressed "Got it" on stays hidden.
 */
export function getOnboardingTip(stats: LibraryStatsResponse | undefined, flags: OnboardingTipFlags): OnboardingTip | null {
    if (!stats) return null;

    if (!stats.firstEntityCreated) {
        return flags.tip1Dismissed ? null : 1;
    }

    if (stats.includedEntitiesCount >= 1 && !stats.playerOpened && !flags.tip2Dismissed) return 2;

    return null;
}
