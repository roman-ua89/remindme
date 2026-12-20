import { describe, expect, it } from 'vitest';

import { formatRelativeTime } from '@/features/admin/utils/relative-time';

const NOW = new Date('2026-12-20T10:00:00Z');

const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe('formatRelativeTime', () => {
    it('reads a message from the last minute as now', () => {
        expect(formatRelativeTime(ago(0), NOW)).toBe('now');
        expect(formatRelativeTime(ago(59_000), NOW)).toBe('now');
    });

    it('counts minutes, hours and days', () => {
        expect(formatRelativeTime(ago(5 * 60_000), NOW)).toBe('5 minutes ago');
        expect(formatRelativeTime(ago(60 * 60_000), NOW)).toBe('1 hour ago');
        expect(formatRelativeTime(ago(3 * 60 * 60_000), NOW)).toBe('3 hours ago');
        expect(formatRelativeTime(ago(24 * 60 * 60_000), NOW)).toBe('yesterday');
        expect(formatRelativeTime(ago(3 * 24 * 60 * 60_000), NOW)).toBe('3 days ago');
    });

    it('counts months and years for older messages', () => {
        expect(formatRelativeTime(ago(60 * 24 * 60 * 60_000), NOW)).toBe('2 months ago');
        expect(formatRelativeTime(ago(2 * 365 * 24 * 60 * 60_000), NOW)).toBe('2 years ago');
    });

    it('reads a date in the future as now', () => {
        expect(formatRelativeTime(new Date(NOW.getTime() + 10 * 60_000), NOW)).toBe('now');
    });

    it('accepts an ISO string, as the API sends', () => {
        expect(formatRelativeTime('2026-12-20T09:55:00.000Z', NOW)).toBe('5 minutes ago');
    });
});
