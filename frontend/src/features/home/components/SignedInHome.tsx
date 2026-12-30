import { PageContainer } from '@/components/layout/PageContainer';
import { DailyActivityChart } from '@/features/activity/components/DailyActivityChart';
import { PlayerTimeChart } from '@/features/activity/components/PlayerTimeChart';
import { FirstCardPanel } from '@/features/home/components/FirstCardPanel';
import { TreeCard } from '@/features/home/components/TreeCard';
import { GettingStarted } from '@/features/onboarding/components/GettingStarted';
import { useLibraryStats } from '@/features/stats/queries/use-library-stats';

/**
 * Home for a signed-in user. Until the first card was ever created it shows an example card instead of the tree and the charts,
 * which have nothing to measure yet. Once a card exists but the Player was never opened, it shows the tree with its buttons and no charts.
 * While the stats load it shows neither, so a new user never sees a flash of empty charts; if they fail to load, it shows the full page.
 */
export const SignedInHome = () => {
    // `isFetched`, not `isPending`: a refetch after an error goes back to pending, which would unmount TreeCard and loop.
    const { data: stats, isFetched } = useLibraryStats();
    const hasNoCardYet = stats?.firstEntityCreated === false;
    const isBeforeFirstRecall = stats !== undefined && stats.firstEntityCreated && !stats.playerOpened;

    return (
        <PageContainer className='flex flex-col gap-5.5 py-7'>
            <GettingStarted page='home' />

            {!isFetched ? null : hasNoCardYet ? (
                <FirstCardPanel />
            ) : isBeforeFirstRecall ? (
                <TreeCard beforeFirstRecall includedEntitiesCount={stats.includedEntitiesCount} />
            ) : (
                <>
                    <TreeCard />

                    <div className='grid grid-cols-1 gap-5 md:grid-cols-2'>
                        <DailyActivityChart />
                        <PlayerTimeChart />
                    </div>
                </>
            )}
        </PageContainer>
    );
};
