import { useMutation } from '@tanstack/react-query';
import i18next from 'i18next';
import { toast } from 'sonner';

import { sendFeedback } from '@/features/feedback/api';
import { ApiClientError } from '@/lib/api-client';
import { toastApiError } from '@/lib/auth';

export function useSendFeedback() {
    return useMutation({
        mutationFn: sendFeedback,
        onSuccess: () => {
            toast.success(i18next.t('feedback.sent'));
        },
        onError: (error) => {
            // Field errors show under their fields, so they get no toast. Anything else (such as a 429) is toasted.
            if (error instanceof ApiClientError && error.fieldErrors?.length) return;
            toastApiError(error);
        },
    });
}
