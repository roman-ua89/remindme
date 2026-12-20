import { useNavigate } from '@tanstack/react-router';

import { Spinner } from '@/components/ui/spinner';
import { AdminFeedbackFilterPill } from '@/features/admin/components/AdminFeedbackFilterPill';
import { AdminFeedbackPagination } from '@/features/admin/components/AdminFeedbackPagination';
import { AdminFeedbackRow } from '@/features/admin/components/AdminFeedbackRow';
import type { AdminFeedbackFilter, AdminFeedbackSearch } from '@/features/admin/schemas';
import { useAdminFeedbackList } from '@/features/admin/queries/use-admin-feedback-list';
import { toFeedbackListQuery } from '@/features/admin/utils/feedback-list';

type AdminFeedbackListCardProps = AdminFeedbackSearch;

/** The list state: filter pill, newest-first rows of five, and the pager. The filter and page live in the URL. */
export const AdminFeedbackListCard = ({ filter, page }: AdminFeedbackListCardProps) => {
    const navigate = useNavigate();
    const { data, isPending, isError } = useAdminFeedbackList(toFeedbackListQuery(filter, page));

    const goToList = (next: Partial<AdminFeedbackSearch>) => navigate({ to: '/account/admin/feedback', search: { filter, page, ...next } });

    const openFeedback = (id: string) =>
        navigate({ to: '/account/admin/feedback/$feedbackId', params: { feedbackId: id }, search: { filter, page } });

    return (
        <section aria-labelledby='admin-feedback-title' className='flex flex-col gap-5 rounded-xl border border-border bg-card px-5 py-4.5'>
            <div className='flex flex-col gap-3.5'>
                <h2 id='admin-feedback-title' className='font-heading text-xl font-medium'>
                    Feedback
                </h2>
                <AdminFeedbackFilterPill
                    value={filter}
                    counts={data?.counts}
                    onChange={(next: AdminFeedbackFilter) => goToList({ filter: next, page: 1 })}
                />
            </div>

            {isPending ? (
                <div className='flex h-[220px] items-center justify-center'>
                    <Spinner />
                </div>
            ) : isError ? (
                <div className='flex h-[220px] items-center justify-center text-sm text-muted-foreground'>Could not load the feedback.</div>
            ) : data.items.length === 0 ? (
                <div className='flex h-[220px] items-center justify-center text-sm text-muted-foreground'>No feedback here.</div>
            ) : (
                <>
                    <ul className='flex flex-col'>
                        {data.items.map((feedback) => (
                            <AdminFeedbackRow key={feedback.id} feedback={feedback} onOpen={openFeedback} />
                        ))}
                    </ul>
                    {data.totalPages > 1 ? (
                        <AdminFeedbackPagination page={page} totalPages={data.totalPages} onPageChange={(next) => goToList({ page: next })} />
                    ) : null}
                </>
            )}
        </section>
    );
};
