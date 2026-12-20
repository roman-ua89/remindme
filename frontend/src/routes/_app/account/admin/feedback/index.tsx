import { createFileRoute } from '@tanstack/react-router';

import { AdminFeedbackListPage } from '@/features/admin/components/AdminFeedbackListPage';
import { adminFeedbackSearchSchema } from '@/features/admin/schemas';

export const Route = createFileRoute('/_app/account/admin/feedback/')({
    validateSearch: adminFeedbackSearchSchema,
    component: AdminFeedbackListRoute,
});

function AdminFeedbackListRoute() {
    const search = Route.useSearch();
    return <AdminFeedbackListPage search={search} />;
}
