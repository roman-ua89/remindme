import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { queryKeys } from '@/lib/query-keys';

/**
 * Runs when an API call answers 401 while this tab thinks it is signed in: the session ended elsewhere. The tab becomes
 * a guest, drops the per-user caches and opens sign-in. A guest tab, or one already handled, is left alone, so a burst
 * of failing requests acts once.
 */
export function handleSessionEnded(queryClient: QueryClient, openSignIn: () => void) {
    if (!queryClient.getQueryData(queryKeys.auth.currentUser)) return;

    clearSessionQueries(queryClient);
    toast.info('Your session has ended. Sign in again.', { id: 'session-ended' });
    openSignIn();
}
