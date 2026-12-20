import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { verifyEmail } from '@/features/auth/api';
import { translateApiMessage } from '@/i18n/translate';

// Errors have no toast: the verify page shows them inline.
export function useVerifyEmail() {
    const navigate = useNavigate();

    return useMutation({
        mutationFn: verifyEmail,
        onSuccess: async (result) => {
            // The link only verifies; it starts no session. The user signs in with their password in the dialog.
            toast.success(translateApiMessage(result));
            // Replace: going back would reopen the link, which works only once.
            await navigate({ to: '/', search: { auth: 'login' }, replace: true });
        },
    });
}
