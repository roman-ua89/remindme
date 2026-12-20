import { createFileRoute } from '@tanstack/react-router';

import { AdminOverviewPage } from '@/features/admin/components/AdminOverviewPage';

export const Route = createFileRoute('/_app/account/admin/')({
    component: AdminOverviewPage,
});
