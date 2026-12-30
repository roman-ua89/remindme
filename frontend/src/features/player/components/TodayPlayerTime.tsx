import { useTodayActivity } from '@/features/activity/queries/use-today-activity';
import { isOnboardingPending } from '@/features/onboarding/utils/is-onboarding-pending';
import { PlayerTimeDisplay } from '@/features/player/components/PlayerTimeDisplay';
import { PLAYER_DAILY_GOAL_MINUTES } from '@/features/player/constants';
import { useLibraryStats } from '@/features/stats/queries/use-library-stats';

/**
 * Today's saved Player time for the app header (static: time only counts inside the Player).
 * Hidden until the user has a card and has opened the Player; if the stats fail to load, it shows.
 * Refetched on every header mount; leaving the Player invalidates it.
 */
export const TodayPlayerTime = () => {
    // `isFetched`, not `isPending`: a refetch after an error goes back to pending, which would hide the timer and loop.
    const { data: stats, isFetched } = useLibraryStats();

    // Nothing is requested while hidden: today's activity loads only in the inner component.
    if (!isFetched || (stats !== undefined && isOnboardingPending(stats))) {
        return null;
    }

    return <TodayPlayerTimeValue />;
};

const TodayPlayerTimeValue = () => {
    const { data, isError } = useTodayActivity();

    if (isError) {
        return null;
    }

    return <PlayerTimeDisplay seconds={data?.playerSeconds ?? null} goalMinutes={PLAYER_DAILY_GOAL_MINUTES} goalClassName='hidden sm:inline' />;
};
