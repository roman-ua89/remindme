import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { resendEmailChange } from '@/features/account/api';
import { toastApiError } from '@/lib/auth';

export function useResendEmailChange() {
    return useMutation({
        mutationFn: resendEmailChange,
        onSuccess: (result) => {
            toast.success(result.message);
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
