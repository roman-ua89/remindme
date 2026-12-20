import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';

import { changePassword } from '@/features/account/api';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';
import { toastApiError } from '@/lib/auth';

export function useChangePassword() {
    return useMutation({
        mutationFn: changePassword,
        onSuccess: (result) => {
            // The User DTO does not change, so there is no query to invalidate.
            toast.success(translateApiMessage(result));
        },
        onError: (error) => {
            // The password card shows field errors (a wrong current password, or a new one equal to it) under their fields, so they get no toast.
            if (error instanceof ApiClientError && error.fieldErrors?.length) return;
            toastApiError(error);
        },
    });
}
