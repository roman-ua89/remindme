import { createFileRoute } from '@tanstack/react-router';

import { AdminFeedbackDetailPage } from '@/features/admin/components/AdminFeedbackDetailPage';
import { adminFeedbackSearchSchema } from '@/features/admin/schemas';

export const Route = createFileRoute('/_app/account/admin/feedback/$feedbackId')({
    validateSearch: adminFeedbackSearchSchema,
    component: AdminFeedbackDetailRoute,
});

function AdminFeedbackDetailRoute() {
    const { feedbackId } = Route.useParams();
    const search = Route.useSearch();
    return <AdminFeedbackDetailPage feedbackId={feedbackId} search={search} />;
}
