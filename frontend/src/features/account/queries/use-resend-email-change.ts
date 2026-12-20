import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { resendEmailChange } from '@/features/account/api';
import { translateApiMessage } from '@/i18n/translate';
import { toastApiError } from '@/lib/auth';

export function useResendEmailChange() {
    return useMutation({
        mutationFn: resendEmailChange,
        onSuccess: (result) => {
            toast.success(translateApiMessage(result));
        },
        onError: (error) => {
            toastApiError(error);
        },
    });
}
