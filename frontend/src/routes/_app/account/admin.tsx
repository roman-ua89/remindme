import { createFileRoute, redirect } from '@tanstack/react-router';

import { AdminOverviewPage } from '@/features/admin/components/AdminOverviewPage';
import { currentUserQueryOptions } from '@/features/auth/queries/current-user-query';

export const Route = createFileRoute('/_app/account/admin')({
    beforeLoad: async ({ context }) => {
        const user = await context.queryClient.fetchQuery(currentUserQueryOptions());
        if (!user?.permissions.includes('users:manage')) throw redirect({ to: '/account' });
    },
    component: AdminOverviewPage,
});
