import { AdminFeedbackDetailCard } from '@/features/admin/components/AdminFeedbackDetailCard';
import { AdminPageFrame, FEEDBACK_CRUMBS } from '@/features/admin/components/AdminPageFrame';
import type { AdminFeedbackSearch } from '@/features/admin/schemas';

type AdminFeedbackDetailPageProps = {
    feedbackId: string;
    search: AdminFeedbackSearch;
};

export const AdminFeedbackDetailPage = ({ feedbackId, search }: AdminFeedbackDetailPageProps) => (
    <AdminPageFrame crumbs={FEEDBACK_CRUMBS}>
        <AdminFeedbackDetailCard feedbackId={feedbackId} search={search} />
    </AdminPageFrame>
);
