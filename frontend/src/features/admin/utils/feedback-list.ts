import type { AdminFeedbackListQuery } from '@remindme/contracts/feedback';

import type { AdminFeedbackFilter } from '@/features/admin/schemas';

export const FEEDBACK_PAGE_SIZE = 5;

/** Page numbers shown in the pager at once, around the current page (the design shows 1 2 3). */
const PAGE_WINDOW = 3;

export const ADMIN_FEEDBACK_FILTERS: Array<{ value: AdminFeedbackFilter; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: 'Unread' },
    { value: 'bug', label: 'Bug' },
    { value: 'idea', label: 'Idea' },
    { value: 'other', label: 'Other' },
];

/** The list request for a filter and a page: Unread sends `unread`, a type sends `type`, All sends neither. */
export function toFeedbackListQuery(filter: AdminFeedbackFilter, page: number): AdminFeedbackListQuery {
    const query: AdminFeedbackListQuery = { page, pageSize: FEEDBACK_PAGE_SIZE };
    if (filter === 'unread') query.unread = true;
    if (filter === 'bug' || filter === 'idea' || filter === 'other') query.type = filter;
    return query;
}

/** The page numbers in the pager: up to three around `page`, kept within 1..totalPages. */
export function getPageWindow(page: number, totalPages: number): number[] {
    const last = Math.max(1, totalPages);
    const start = Math.max(1, Math.min(page - 1, last - PAGE_WINDOW + 1));
    const end = Math.min(last, start + PAGE_WINDOW - 1);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}
