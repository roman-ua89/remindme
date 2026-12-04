import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { logout } from '@/features/auth/api';
import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';

export function useLogout() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    return useMutation({
        mutationFn: logout,
        onSuccess: async () => {
            clearSessionQueries(queryClient);
            await navigate({ to: '/' });
        },
    });
}
