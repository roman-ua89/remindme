import { deleteAccountSchema, requestEmailChangeSchema, updateProfileSchema } from '@remindme/contracts/auth';
import { MessageKey, messages } from '@remindme/contracts/messages';
import type { z } from 'zod';

/** The form keeps the name as typed (`raw` resolver mode): the API trims it and stores an empty name as null. */
export const profileFormSchema = updateProfileSchema;

export type ProfileFormValues = z.input<typeof profileFormSchema>;

/** The new address must differ from the current one. The API compares lowercased addresses, so this does too. */
export const createEmailChangeFormSchema = (currentEmail: string) =>
    requestEmailChangeSchema.refine((values) => values.newEmail.toLowerCase() !== currentEmail.toLowerCase(), {
        message: messages[MessageKey.AUTH_EMAIL_UNCHANGED],
        path: ['newEmail'],
    });

export type EmailChangeFormValues = z.infer<ReturnType<typeof createEmailChangeFormSchema>>;

/** The typed email must match the account email; the API compares lowercased addresses, so this does too. */
export const createDeleteAccountFormSchema = (currentEmail: string) =>
    deleteAccountSchema.refine((values) => values.confirmEmail.toLowerCase() === currentEmail.toLowerCase(), {
        message: messages[MessageKey.AUTH_CONFIRM_EMAIL_MISMATCH],
        path: ['confirmEmail'],
    });

export type DeleteAccountFormValues = z.infer<ReturnType<typeof createDeleteAccountFormSchema>>;
