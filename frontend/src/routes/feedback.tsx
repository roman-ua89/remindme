import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { feedbackTypeSchema } from '@remindme/contracts/feedback';

import { FeedbackPage } from '@/features/feedback/components/FeedbackPage';
import { getSafeRedirect } from '@/lib/auth';

const feedbackSearchSchema = z.object({
    /** Idea, Bug or Other. The footer's Found a bug? button sends `bug`; anything else opens Idea. */
    type: feedbackTypeSchema.catch('idea'),
    /** The page the user came from. Dropped unless it is a path on this site. */
    from: z
        .string()
        .optional()
        .catch(undefined)
        .transform((from) => getSafeRedirect(from)),
});

export const Route = createFileRoute('/feedback')({
    validateSearch: feedbackSearchSchema,
    component: FeedbackRoute,
});

function FeedbackRoute() {
    const { type, from } = Route.useSearch();
    return <FeedbackPage type={type} from={from} />;
}
