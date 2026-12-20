import { replyToFeedbackSchema } from '@remindme/contracts/feedback';
import { z } from 'zod';

/** The list filter: All, Unread, or one message type. */
export const adminFeedbackFilterSchema = z.enum(['all', 'unread', 'bug', 'idea', 'other']);

export type AdminFeedbackFilter = z.infer<typeof adminFeedbackFilterSchema>;

/** Search params of the feedback list and of an opened message (so "All feedback" comes back to the same page). */
export const adminFeedbackSearchSchema = z.object({
    filter: adminFeedbackFilterSchema.catch('all'),
    page: z.coerce.number().int().min(1).catch(1),
});

export type AdminFeedbackSearch = z.infer<typeof adminFeedbackSearchSchema>;

/** The reply form sends the API payload as it is, so it uses the contract schema (its messages are English, as the admin is). */
export const replyFormSchema = replyToFeedbackSchema;

export type ReplyFormValues = z.infer<typeof replyFormSchema>;
