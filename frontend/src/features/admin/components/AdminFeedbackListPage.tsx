import { AdminFeedbackListCard } from '@/features/admin/components/AdminFeedbackListCard';
import { AdminPageFrame, FEEDBACK_CRUMBS } from '@/features/admin/components/AdminPageFrame';
import type { AdminFeedbackSearch } from '@/features/admin/schemas';

type AdminFeedbackListPageProps = {
    search: AdminFeedbackSearch;
};

export const AdminFeedbackListPage = ({ search }: AdminFeedbackListPageProps) => (
    <AdminPageFrame crumbs={FEEDBACK_CRUMBS}>
        <AdminFeedbackListCard filter={search.filter} page={search.page} />
    </AdminPageFrame>
);
