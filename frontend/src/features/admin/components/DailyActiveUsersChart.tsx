import { useMemo } from 'react';
import { format } from 'date-fns';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import type { AdminOverviewDailyActiveUser } from '@/features/admin/types';
import { dayAxisTickDates } from '@/features/admin/utils/axis-ticks';
import { dayOfMonth } from '@/features/admin/utils/format';

const chartConfig = {
    users: { label: 'Active users', color: 'var(--chart-revised)' },
} satisfies ChartConfig;

const tickStyle = { fill: 'var(--muted-foreground)', fontSize: 10 };

type Props = {
    data: Array<AdminOverviewDailyActiveUser>;
};

export const DailyActiveUsersChart = ({ data }: Props) => {
    const xTicks = useMemo(() => dayAxisTickDates(data.map(({ date }) => date)), [data]);

    return (
        <section aria-labelledby='daily-active-users-title' className='flex flex-col gap-2.5 rounded-xl border border-border px-5 py-4'>
            <h3 id='daily-active-users-title' className='text-[13px] font-semibold tracking-[0.12em] text-muted-foreground uppercase'>
                Daily active users
            </h3>

            <ChartContainer config={chartConfig} className='aspect-auto h-[120px] w-full'>
                <BarChart accessibilityLayer data={data} margin={{ left: -20, right: 12 }}>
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
                    <YAxis allowDecimals={false} tickCount={3} tickLine={false} axisLine={false} width={48} tick={tickStyle} />
                    <ChartTooltip
                        cursor={false}
                        content={
                            <ChartTooltipContent
                                labelFormatter={(_label, payload) => {
                                    const date = (payload[0]?.payload as AdminOverviewDailyActiveUser | undefined)?.date;
                                    return date ? format(new Date(`${date}T00:00:00`), 'EEE, d MMM') : null;
                                }}
                            />
                        }
                    />
                    <Bar dataKey='users' fill='var(--color-users)' maxBarSize={14} radius={[3, 3, 0, 0]} />
                </BarChart>
            </ChartContainer>
        </section>
    );
};
