import {
    FEEDBACK_MESSAGE_MAX_LENGTH,
    FEEDBACK_MESSAGE_MIN_LENGTH,
    FEEDBACK_TITLE_MAX_LENGTH,
    FEEDBACK_TITLE_MIN_LENGTH,
    feedbackTypeSchema,
} from '@remindme/contracts/feedback';
import { z } from 'zod';

import { emailFieldSchema } from '@/features/auth/schemas';

/*
 * The rules repeat @remindme/contracts/feedback on purpose. The contract's messages are English text, and a form can only
 * translate messages that are translation keys (see features/auth/schemas.ts). Keep the limits in step with the contract.
 */

const feedbackFieldsSchema = z.object({
    type: feedbackTypeSchema,
    title: z
        .string()
        .trim()
        .min(1, 'feedback.validation.subjectRequired')
        .min(FEEDBACK_TITLE_MIN_LENGTH, 'feedback.validation.subjectTooShort')
        .max(FEEDBACK_TITLE_MAX_LENGTH, 'feedback.validation.subjectTooLong'),
    message: z
        .string()
        .trim()
        .min(1, 'feedback.validation.messageRequired')
        .min(FEEDBACK_MESSAGE_MIN_LENGTH, 'feedback.validation.messageTooShort')
        .max(FEEDBACK_MESSAGE_MAX_LENGTH, 'feedback.validation.messageTooLong'),
    /** Only a guest types an email. A signed-in user has no Email field, and the API takes the account email. */
    email: z.string(),
});

/** The form for a guest adds a required, checked Email field; a signed-in user's form has none. */
export const createFeedbackFormSchema = (isGuest: boolean) =>
    isGuest ? feedbackFieldsSchema.extend({ email: emailFieldSchema }) : feedbackFieldsSchema;

export type FeedbackFormValues = z.infer<typeof feedbackFieldsSchema>;
