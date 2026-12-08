import { format } from 'date-fns';
import { RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AdminOverviewTile } from '@/features/admin/components/AdminOverviewTile';
import { AdminPlayerTimeChart } from '@/features/admin/components/AdminPlayerTimeChart';
import { DailyActiveUsersChart } from '@/features/admin/components/DailyActiveUsersChart';
import { useAdminOverview } from '@/features/admin/queries/use-admin-overview';
import { formatPercent } from '@/features/admin/utils/format';
import { cn } from '@/lib/utils';

export const AdminOverviewCard = () => {
    const { data, isPending, isFetching, refetch } = useAdminOverview();

    return (
        <section aria-labelledby='admin-overview-title' className='flex flex-col gap-5 rounded-xl border border-border bg-card px-5 py-4.5'>
            <div className='flex items-start justify-between gap-3'>
                <div className='flex flex-col gap-1'>
                    <h2 id='admin-overview-title' className='font-heading text-xl font-medium'>
                        Overview
                    </h2>
                    {data ? (
                        <p className='text-sm text-muted-foreground'>
                            Today, {format(new Date(`${data.today}T00:00:00`), 'd MMM yyyy')} · updated {format(new Date(data.generatedAt), 'HH:mm')}
                        </p>
                    ) : null}
                </div>
                <Button variant='outline' size='icon' aria-label='Refresh' disabled={isFetching} onClick={() => void refetch()}>
                    <RefreshCw className={cn(isFetching && 'animate-spin')} />
                </Button>
            </div>

            {isPending ? (
                <div className='flex h-[220px] items-center justify-center'>
                    <Spinner />
                </div>
            ) : !data ? (
                <div className='flex h-[220px] items-center justify-center text-sm text-muted-foreground'>Could not load the overview.</div>
            ) : (
                <>
                    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
                        <AdminOverviewTile label='Registered users' value={String(data.registeredUsers)} hint={`+${data.newThisWeek} this week`} />
                        <AdminOverviewTile
                            label='Active in last 7 days'
                            value={String(data.activeThisWeek.count)}
                            hint={`${formatPercent(data.activeThisWeek.share)} of users`}
                        />
                        <AdminOverviewTile label='Not verified yet' value={String(data.notVerified)} hint='Resend from Users' hintTone='warning' />
                        <AdminOverviewTile
                            label='Entities total'
                            value={String(data.entitiesTotal)}
                            hint={`+${data.entitiesNewThisWeek} this week`}
                        />
                    </div>

                    <div className='grid items-start gap-5 lg:grid-cols-2'>
                        <DailyActiveUsersChart data={data.dailyActiveUsers} />
                        <AdminPlayerTimeChart playerTime={data.playerTime} />
                    </div>
                </>
            )}
        </section>
    );
};
