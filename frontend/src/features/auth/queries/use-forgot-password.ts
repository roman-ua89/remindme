import { useMutation } from '@tanstack/react-query';

import { forgotPassword } from '@/features/auth/api';
import { toastApiError } from '@/lib/auth';

export function useForgotPassword() {
    return useMutation({
        mutationFn: forgotPassword,
        onError: (error) => {
            toastApiError(error);
        },
    });
}
