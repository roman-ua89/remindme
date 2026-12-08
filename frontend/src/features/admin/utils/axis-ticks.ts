import { dayAxisTicks } from '@/features/activity/utils/axis-ticks';
import { dayOfMonth } from '@/features/admin/utils/format';

/**
 * Dates to label on the x-axis of a 30-day chart, using the Home day ticks (1, 5, 10 …).
 * Returns dates, not day numbers: the window can span two months, so one day number can appear twice.
 */
export function dayAxisTickDates(dates: Array<string>): Array<string> {
    const tickDays = new Set(dayAxisTicks(dates.map(dayOfMonth)));
    // Skip a tick less than 3 days after the last one (e.g. 30 → 1 across a month end), or the labels overlap.
    const ticks: Array<string> = [];
    let lastIndex = -Infinity;
    dates.forEach((date, index) => {
        if (tickDays.has(dayOfMonth(date)) && index - lastIndex >= 3) {
            ticks.push(date);
            lastIndex = index;
        }
    });
    return ticks;
}
