import { describe, expect, it } from 'vitest';

import { FEEDBACK_TITLE_MAX_LENGTH } from '@remindme/contracts/feedback';

import { getAttachedParts, getReplyTitle } from '@/features/admin/utils/feedback-message';

describe('getReplyTitle', () => {
    it('prefixes the subject with Re:', () => {
        expect(getReplyTitle('Dark mode')).toBe('Re: Dark mode');
    });

    it('cuts the title to the limit, so the prefilled form stays valid', () => {
        const title = getReplyTitle('a'.repeat(80));
        expect(title).toHaveLength(FEEDBACK_TITLE_MAX_LENGTH);
        expect(title.startsWith('Re: aaa')).toBe(true);
    });
});

describe('getAttachedParts', () => {
    it('labels the page, version and screen, and leaves the browser unlabelled', () => {
        expect(getAttachedParts({ page: '/player', appVersion: '1.0.0', userAgent: 'Mozilla/5.0', screenSize: '1440x900' })).toEqual([
            { label: 'page', value: '/player' },
            { label: 'version', value: '1.0.0' },
            { label: null, value: 'Mozilla/5.0' },
            { label: 'screen', value: '1440x900' },
        ]);
    });
});
