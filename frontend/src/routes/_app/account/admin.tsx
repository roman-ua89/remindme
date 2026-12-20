import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';

import { currentUserQueryOptions } from '@/features/auth/queries/current-user-query';

/** Layout of the admin pages (`users:manage`): the guard here covers the Overview and the Feedback pages below it. */
export const Route = createFileRoute('/_app/account/admin')({
    beforeLoad: async ({ context }) => {
        const user = await context.queryClient.fetchQuery(currentUserQueryOptions());
        if (!user?.permissions.includes('users:manage')) throw redirect({ to: '/account' });
    },
    component: Outlet,
});
