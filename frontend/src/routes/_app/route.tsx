import { Outlet, createFileRoute, redirect } from '@tanstack/react-router';

import { currentUserQueryOptions } from '@/features/auth/queries/current-user-query';

export const Route = createFileRoute('/_app')({
    beforeLoad: async ({ context, location }) => {
        const user = await context.queryClient.fetchQuery(currentUserQueryOptions());
        if (user !== null) return;

        throw redirect({ to: '/', search: { auth: 'login', redirect: location.href } });
    },
    component: AppLayout,
});

function AppLayout() {
    return <Outlet />;
}
