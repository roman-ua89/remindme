import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { logoutEverywhere } from '@/features/auth/api';
import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { translateApiMessage } from '@/i18n/translate';
import { toastApiError } from '@/lib/auth';

export function useLogoutEverywhere() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: logoutEverywhere,
        onSuccess: async (result) => {
            clearSessionQueries(queryClient);
            toast.success(translateApiMessage(result));
            await navigate({ to: '/' });
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
