import ReactDOM from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';
import '@/i18n';
import { handleSessionEnded } from '@/features/auth/utils/session-ended';
import { setSessionEndedHandler } from '@/lib/api-client';
import { queryClient } from '@/lib/query-client';

const router = createRouter({
    routeTree,
    context: {
        queryClient,
    },
    defaultPreload: 'intent',
    notFoundMode: 'root',
    scrollRestoration: true,
});

// A 401 from a page's request means the session ended elsewhere: sign in again, then come back to this page.
setSessionEndedHandler(() =>
    handleSessionEnded(queryClient, () => {
        const { href, pathname } = router.state.location;
        void router.navigate({ to: '/', search: { auth: 'login', redirect: pathname === '/' ? undefined : href } });
    }),
);

declare module '@tanstack/react-router' {
    interface Register {
        router: typeof router;
    }
}

const rootElement = document.getElementById('app')!;

if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(<RouterProvider router={router} />);
}
