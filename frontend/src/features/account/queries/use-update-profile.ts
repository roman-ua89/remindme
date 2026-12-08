import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { updateProfile } from '@/features/account/api';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateProfile,
        onSuccess: (user) => {
            // The header and the account page both read the current user, so the saved profile replaces it.
            queryClient.setQueryData(queryKeys.auth.currentUser, user);
            toast.success('Profile saved');
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
