import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { resendVerification } from '@/features/auth/api';
import { translateApiMessage } from '@/i18n/translate';
import { toastApiError } from '@/lib/auth';

export function useResendVerification() {
    return useMutation({
        mutationFn: resendVerification,
        onSuccess: (result) => {
            toast.success(translateApiMessage(result));
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
