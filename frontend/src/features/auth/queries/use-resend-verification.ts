import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { resendVerification } from '@/features/auth/api';
import { toastApiError } from '@/lib/auth';

export function useResendVerification() {
    return useMutation({
        mutationFn: resendVerification,
        onSuccess: (result) => {
            toast.success(result.message);
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
