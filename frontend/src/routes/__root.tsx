import { Outlet, createRootRouteWithContext, notFound, redirect, useRouterState } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { TanStackDevtools } from '@tanstack/react-devtools';
import { QueryClientProvider } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { SunGlow } from '@/components/brand/SunGlow';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { Toaster } from '@/components/ui/sonner';
import { currentUserQueryOptions } from '@/features/auth/queries/current-user-query';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { AccountLanguageSync } from '@/features/language/components/AccountLanguageSync';
import { MobileGate } from '@/features/mobile-placeholder/components/MobileGate';
import { NotFoundPage } from '@/features/not-found/components/NotFoundPage';
import { useScore } from '@/features/score/queries/use-score';
import { getAuthRedirect } from '@/lib/auth';
import { queryClient } from '@/lib/query-client';

import '../index.css';

export const Route = createRootRouteWithContext<{
    queryClient: QueryClient;
}>()({
    beforeLoad: async ({ context, location, matches }) => {
        const user = await context.queryClient.fetchQuery(currentUserQueryOptions());

        // An address no route matches gets the 404 page for guests and signed-in users alike. Thrown before the guard below,
        // so the guard cannot redirect it first.
        if (matches.some((match) => match.globalNotFound)) throw notFound();

        const authRedirect = getAuthRedirect({
            isAuthenticated: user !== null,
            pathname: location.pathname,
        });

        // A guest is sent to sign in with the page they asked for, so sign-in can open it.
        if (authRedirect) throw redirect({ to: '/', search: authRedirect.openLogin ? { auth: 'login', redirect: location.href } : {} });
    },
    notFoundComponent: NotFoundPage,
    component: RootComponent,
});

/** Sun gradation of the logged-in user's level; guests and users whose score has not loaded yet get 2. */
const SunForUser = () => {
    const { data: user } = useCurrentUser();
    const isLoggedIn = typeof user?.id === 'string';
    const { data: score } = useScore({ enabled: isLoggedIn });

    const gradation = isLoggedIn ? score?.sunGradation : undefined;

    return <SunGlow gradation={gradation === 1 || gradation === 3 ? gradation : 2} />;
};

/** Every page has the footer except the Player, which has none. */
const PageFooter = () => {
    const isPlayerPage = useRouterState({ select: (state) => state.location.pathname === '/player' });

    return isPlayerPage ? null : <SiteFooter />;
};

function RootComponent() {
    return (
        <QueryClientProvider client={queryClient}>
            <AccountLanguageSync />
            <MobileGate>
                {/* A column at least one screen tall: the footer sits at the bottom of a short page and scrolls down with a long one. */}
                <div className='relative isolate flex min-h-svh flex-col'>
                    <SunForUser />
                    <div className='flex flex-1 flex-col'>
                        <Outlet />
                    </div>
                    <PageFooter />
                </div>
                <Toaster />
            </MobileGate>
            <TanStackDevtools
                config={{
                    position: 'bottom-right',
                }}
                plugins={[
                    {
                        name: 'TanStack Router',
                        render: <TanStackRouterDevtoolsPanel />,
                    },
                ]}
            />
        </QueryClientProvider>
    );
}
