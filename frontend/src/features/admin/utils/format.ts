/** Day of the month from a `YYYY-MM-DD` string. */
export const dayOfMonth = (date: string): number => Number(date.slice(8, 10));

/** `1 h 5 min`, `12 min`, `< 1 min` or `0 min`. Same rules as the Time in Player chart on Home. */
export function formatDuration(seconds: number): string {
    if (seconds > 0 && seconds < 60) {
        return '< 1 min';
    }
    const totalMinutes = Math.round(seconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return hours > 0 ? `${hours} h ${minutes} min` : `${minutes} min`;
}

/** A `0`–`1` ratio as a whole percentage. */
export function formatPercent(ratio: number): string {
    return `${Math.round(ratio * 100)}%`;
}
