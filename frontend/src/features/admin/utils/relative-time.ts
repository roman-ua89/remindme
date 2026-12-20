const UNITS: Array<{ unit: Intl.RelativeTimeFormatUnit; seconds: number }> = [
    { unit: 'year', seconds: 365 * 24 * 60 * 60 },
    { unit: 'month', seconds: 30 * 24 * 60 * 60 },
    { unit: 'day', seconds: 24 * 60 * 60 },
    { unit: 'hour', seconds: 60 * 60 },
    { unit: 'minute', seconds: 60 },
];

const formatter = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/**
 * How long ago `date` was, in English (the admin pages are English): "now", "5 minutes ago", "yesterday", "3 days ago".
 * A date in the future, such as from clock skew, reads as "now".
 */
export function formatRelativeTime(date: string | Date, now: Date = new Date()): string {
    const elapsed = Math.max(0, Math.floor((now.getTime() - new Date(date).getTime()) / 1000));

    for (const { unit, seconds } of UNITS) {
        if (elapsed >= seconds) return formatter.format(-Math.floor(elapsed / seconds), unit);
    }
    return formatter.format(0, 'second');
}
