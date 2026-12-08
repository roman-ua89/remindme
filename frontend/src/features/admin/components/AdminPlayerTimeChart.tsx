import { useMemo } from 'react';
import { format } from 'date-fns';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import type { AdminOverviewPlayerTime } from '@/features/admin/types';
import { dayAxisTickDates } from '@/features/admin/utils/axis-ticks';
import { dayOfMonth, formatDuration } from '@/features/admin/utils/format';

const chartConfig = {
    minutes: { label: 'Time in Player', color: 'var(--chart-player-time)' },
} satisfies ChartConfig;

const tickStyle = { fill: 'var(--muted-foreground)', fontSize: 10 };

type ChartRow = { date: string; minutes: number; seconds: number };

type Props = {
    playerTime: AdminOverviewPlayerTime;
};

export const AdminPlayerTimeChart = ({ playerTime }: Props) => {
    const { days, totalSeconds, averageSecondsPerActiveUser } = playerTime;

    const rows = useMemo<Array<ChartRow>>(
        () => days.map(({ date, seconds }) => ({ date, seconds, minutes: Math.round((seconds / 60) * 10) / 10 })),
        [days],
    );

    const xTicks = useMemo(() => dayAxisTickDates(days.map(({ date }) => date)), [days]);

    const averageMinutes = Math.round(averageSecondsPerActiveUser / 60);
    const totalHours = Math.round(totalSeconds / 3600);
    const firstDate = days[0]?.date;

    return (
        <section aria-labelledby='admin-player-time-title' className='flex flex-col gap-2.5 rounded-xl border border-border px-5 py-4'>
            <h3 id='admin-player-time-title' className='text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase'>
                Time in Player · all users
            </h3>

            <div className='flex flex-wrap items-baseline gap-2'>
                <span className='font-heading text-[28px] leading-none font-medium tabular-nums'>{averageMinutes} min</span>
                <span className='text-sm text-muted-foreground'>average per active user, last 7 days</span>
            </div>

            <ChartContainer config={chartConfig} className='aspect-auto h-[120px] w-full'>
                <AreaChart accessibilityLayer data={rows} margin={{ left: -8, right: 12, top: 8 }}>
                    <CartesianGrid vertical={false} stroke='var(--chart-grid)' />
                    <XAxis
                        dataKey='date'
                        axisLine={{ stroke: 'var(--chart-axis)' }}
                        tickLine={false}
                        tickMargin={8}
                        ticks={xTicks}
                        interval={0}
                        tick={tickStyle}
                        tickFormatter={(date: string) => String(dayOfMonth(date))}
                    />
                    <YAxis allowDecimals={false} tickCount={3} tickLine={false} axisLine={false} width={48} unit='m' tick={tickStyle} />
                    <ChartTooltip
                        cursor={false}
                        content={
                            <ChartTooltipContent
                                labelFormatter={(_label, payload) => {
                                    const date = (payload[0]?.payload as ChartRow | undefined)?.date;
                                    return date ? format(new Date(`${date}T00:00:00`), 'EEE, d MMM') : null;
                                }}
                                formatter={(_value, _name, item) => (
                                    <div className='flex w-full items-center justify-between gap-4'>
                                        <span className='text-muted-foreground'>{chartConfig.minutes.label}</span>
                                        <span className='font-mono font-medium text-foreground tabular-nums'>
                                            {formatDuration((item.payload as ChartRow).seconds)}
                                        </span>
                                    </div>
                                )}
                            />
                        }
                    />
                    <Area
                        dataKey='minutes'
                        type='monotone'
                        fill='var(--color-minutes)'
                        fillOpacity={0.14}
                        stroke='var(--color-minutes)'
                        strokeWidth={2}
                    />
                </AreaChart>
            </ChartContainer>

            <p className='text-xs text-muted-foreground'>
                {firstDate ? format(new Date(`${firstDate}T00:00:00`), 'd MMM') : '—'} · Total, last 30 days:{' '}
                {totalSeconds >= 3600 ? `${totalHours} h` : formatDuration(totalSeconds)} · Today
            </p>
        </section>
    );
};
