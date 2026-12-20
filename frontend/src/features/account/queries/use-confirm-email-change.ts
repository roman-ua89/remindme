import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { confirmEmailChange } from '@/features/account/api';
import { currentUserQueryOptions } from '@/features/auth/queries/current-user-query';
import { translateApiMessage } from '@/i18n/translate';
import { queryKeys } from '@/lib/query-keys';

// Errors have no toast: the confirm page shows them inline.
export function useConfirmEmailChange() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: confirmEmailChange,
        onSuccess: async (result) => {
            toast.success(translateApiMessage(result));

            // The cached user still has the old email, and this browser may have been signed out: /me says which.
            await queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
            const user = await queryClient.fetchQuery(currentUserQueryOptions());

            // Replace: going back would reopen the link, which works only once.
            if (user) {
                await navigate({ to: '/account', replace: true });
            } else {
                await navigate({ to: '/', search: { auth: 'login' }, replace: true });
            }
        },
    });
}
