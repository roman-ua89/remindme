import { useMutation, useQueryClient } from '@tanstack/react-query';

import { updateUserSettings } from '@/features/account/api';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

export function useUpdateUserSettings() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateUserSettings,
        onSuccess: (user) => {
            // The saved settings replace the cached current user, so the rest of the app reads the new language.
            queryClient.setQueryData(queryKeys.auth.currentUser, user);
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
