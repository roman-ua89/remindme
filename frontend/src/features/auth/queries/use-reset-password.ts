import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { resetPassword } from '@/features/auth/api';
import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { translateApiMessage } from '@/i18n/translate';
import { toastApiError } from '@/lib/auth';

export function useResetPassword() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: resetPassword,
        onSuccess: (result) => {
            toast.success(translateApiMessage(result));
            // A reset ends every session, so this tab becomes a guest and drops the per-user caches.
            clearSessionQueries(queryClient);
            navigate({ to: '/', search: { auth: 'login' } });
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
