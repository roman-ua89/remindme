import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { replyToAdminFeedback } from '@/features/admin/api';
import type { ReplyToFeedbackInput } from '@/features/admin/types';
import { toastApiError } from '@/lib/auth';
import { queryKeys } from '@/lib/query-keys';

/** Sends the reply for one message. On success the message shows the reply; on failure it is reloaded, so a second reply shows as sent. */
export function useReplyToAdminFeedback(id: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (input: ReplyToFeedbackInput) => replyToAdminFeedback(id, input),
        onSuccess: (feedback) => {
            toast.success('Reply sent.');
            queryClient.setQueryData(queryKeys.admin.feedback.detail(id), feedback);
        },
        onError: (error) => {
            toastApiError(error);
            void queryClient.invalidateQueries({ queryKey: queryKeys.admin.feedback.detail(id) });
        },
    });
}
