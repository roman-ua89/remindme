import type { LibraryStatsResponse } from '@/features/stats/types';

/**
 * Onboarding is not finished while the user has no card or has never opened the Player.
 * Stats that are not known yet (`undefined`) count as pending; callers that must not hide on a failed request check for data first.
 */
export function isOnboardingPending(stats: LibraryStatsResponse | undefined): boolean {
    return !stats || !stats.firstEntityCreated || !stats.playerOpened;
}
