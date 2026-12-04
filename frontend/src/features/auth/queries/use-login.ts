import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { login } from '@/features/auth/api';
import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { getSafeRedirect, toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

/** Signs in, then opens `redirectTo` (the page a guard turned the guest away from) if it is a path on this site, else Home. */
export function useLogin(redirectTo?: string) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: login,
        onSuccess: (user) => {
            // The previous account's stats may still be cached in this tab if its session ended without a logout.
            clearSessionQueries(queryClient);
            queryClient.setQueryData(queryKeys.auth.currentUser, user);

            const safeRedirect = getSafeRedirect(redirectTo);
            void (safeRedirect ? navigate({ href: safeRedirect, replace: true }) : navigate({ to: '/' }));
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
