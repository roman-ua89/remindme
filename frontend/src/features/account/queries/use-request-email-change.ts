import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { requestEmailChange } from '@/features/account/api';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

export function useRequestEmailChange() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: requestEmailChange,
        onSuccess: (result) => {
            // The pending address comes back with /me, which is what shows the pending banner.
            void queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
            toast.success(translateApiMessage(result));
        },
        onError: (error) => {
            // The change card shows field errors (such as a wrong password) under their fields, so they get no toast.
            if (error instanceof ApiClientError && error.fieldErrors?.length) return;
            toastApiError(error);
        },
    });
}
