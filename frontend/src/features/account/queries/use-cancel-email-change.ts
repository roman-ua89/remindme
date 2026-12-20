import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { cancelEmailChange } from '@/features/account/api';
import { translateApiMessage } from '@/i18n/translate';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

export function useCancelEmailChange() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: cancelEmailChange,
        onSuccess: (result) => {
            // The pending address leaves /me, which removes the banner.
            void queryClient.invalidateQueries({ queryKey: queryKeys.auth.currentUser });
            toast.success(translateApiMessage(result));
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
