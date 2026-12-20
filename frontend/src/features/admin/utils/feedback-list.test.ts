import { describe, expect, it } from 'vitest';

import { FEEDBACK_PAGE_SIZE, getPageWindow, toFeedbackListQuery } from '@/features/admin/utils/feedback-list';

describe('toFeedbackListQuery', () => {
    it('sends no filter for All', () => {
        expect(toFeedbackListQuery('all', 2)).toEqual({ page: 2, pageSize: FEEDBACK_PAGE_SIZE });
    });

    it('sends unread for Unread', () => {
        expect(toFeedbackListQuery('unread', 1)).toEqual({ page: 1, pageSize: 5, unread: true });
    });

    it('sends the type for Bug, Idea and Other', () => {
        expect(toFeedbackListQuery('bug', 1)).toEqual({ page: 1, pageSize: 5, type: 'bug' });
        expect(toFeedbackListQuery('idea', 3)).toEqual({ page: 3, pageSize: 5, type: 'idea' });
        expect(toFeedbackListQuery('other', 1)).toEqual({ page: 1, pageSize: 5, type: 'other' });
    });
});

describe('getPageWindow', () => {
    it('shows the first pages when the current page is the first', () => {
        expect(getPageWindow(1, 10)).toEqual([1, 2, 3]);
    });

    it('centres the window on the current page', () => {
        expect(getPageWindow(5, 10)).toEqual([4, 5, 6]);
    });

    it('shows the last pages when the current page is the last', () => {
        expect(getPageWindow(10, 10)).toEqual([8, 9, 10]);
    });

    it('shows only the pages there are', () => {
        expect(getPageWindow(1, 2)).toEqual([1, 2]);
        expect(getPageWindow(1, 1)).toEqual([1]);
        expect(getPageWindow(1, 0)).toEqual([1]);
    });
});
