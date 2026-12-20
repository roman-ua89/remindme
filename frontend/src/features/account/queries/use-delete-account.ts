import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { deleteAccount } from '@/features/account/api';
import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';
import { toastApiError } from '@/lib/auth';

export function useDeleteAccount() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: deleteAccount,
        onSuccess: async (result) => {
            // The account is gone and the API cleared the cookie: the tab becomes a guest, like after a logout.
            clearSessionQueries(queryClient);
            toast.success(translateApiMessage(result));
            await navigate({ to: '/' });
        },
        onError: (error) => {
            // The dialog shows field errors (a wrong password, a mistyped email) under their fields, so they get no toast.
            if (error instanceof ApiClientError && error.fieldErrors?.length) return;
            toastApiError(error);
        },
    });
}
