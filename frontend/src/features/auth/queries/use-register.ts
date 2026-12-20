import { MessageKey } from '@remindme/contracts/messages';
import i18next from 'i18next';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { register } from '@/features/auth/api';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';
import { toastApiError } from '@/lib/auth';

export function useRegister() {
    const navigate = useNavigate();

    const openCheckEmail = (email: string) =>
        navigate({ to: '/', search: { auth: 'check-email' }, state: { registeredEmail: email }, replace: true });

    return useMutation({
        mutationFn: register,
        onSuccess: (_result, input) => {
            // No session: the user opens the emailed link, then signs in with their password. The dialog switches to "Check your email".
            void openCheckEmail(input.email);
        },
        onError: (error, input) => {
            // The email may be the user's own account, still waiting for verification: offer a new link right here.
            if (error instanceof ApiClientError && error.messageKey === MessageKey.AUTH_EMAIL_ALREADY_REGISTERED) {
                toast.error(translateApiMessage(error), {
                    action: { label: i18next.t('auth.login.sendNewLink'), onClick: () => void openCheckEmail(input.email) },
                    // Longer than the default 4 s: the toast holds a button to reach.
                    duration: 10_000,
                });
                return;
            }
            toastApiError(error);
        },
    });
}
