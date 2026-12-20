import { MessageKey } from '@remindme/contracts/messages';
import { z } from 'zod';

import {
    EMAIL_MAX_LENGTH,
    confirmPasswordSchema,
    currentPasswordFieldSchema,
    emailFieldSchema,
    newPasswordFormSchema,
} from '@/features/auth/schemas';

/**
 * The form keeps the name as typed (`raw` resolver mode): the API trims it and stores an empty name as null. The rules repeat
 * @remindme/contracts/auth on purpose, with translation keys as messages (see features/auth/schemas.ts).
 */
export const profileFormSchema = z.object({
    displayName: z
        .string()
        .trim()
        .max(100, 'account.validation.displayNameTooLong')
        .transform((value) => value || null),
});

export type ProfileFormValues = z.input<typeof profileFormSchema>;

/** The new address must differ from the current one. The API compares lowercased addresses, so this does too. */
export const createEmailChangeFormSchema = (currentEmail: string) =>
    z
        .object({
            newEmail: emailFieldSchema,
            currentPassword: currentPasswordFieldSchema,
        })
        .refine((values) => values.newEmail.toLowerCase() !== currentEmail.toLowerCase(), {
            message: `apiMessages.${MessageKey.AUTH_EMAIL_UNCHANGED}`,
            path: ['newEmail'],
        });

export type EmailChangeFormValues = z.infer<ReturnType<typeof createEmailChangeFormSchema>>;

/** The typed email must match the account email; the API compares lowercased addresses, so this does too. */
export const createDeleteAccountFormSchema = (currentEmail: string) =>
    z
        .object({
            currentPassword: currentPasswordFieldSchema,
            confirmEmail: z.string().trim().min(1, 'account.validation.confirmEmailRequired').max(EMAIL_MAX_LENGTH, 'auth.validation.emailTooLong'),
        })
        .refine((values) => values.confirmEmail.toLowerCase() === currentEmail.toLowerCase(), {
            message: `apiMessages.${MessageKey.AUTH_CONFIRM_EMAIL_MISMATCH}`,
            path: ['confirmEmail'],
        });

export type DeleteAccountFormValues = z.infer<ReturnType<typeof createDeleteAccountFormSchema>>;

/**
 * Zod skips an object's refinements while any field has an issue. This lets a cross-field check run as soon as the
 * fields it compares are valid, whatever the third field holds (for example "must be different" before Confirm is filled).
 */
const whenFieldsValid =
    (...fields: string[]) =>
    (payload: { issues: ReadonlyArray<{ path?: ReadonlyArray<PropertyKey> }> }) =>
        payload.issues.every((issue) => !fields.includes(String(issue.path?.[0])));

/**
 * The new password must match its confirmation and differ from the current one, compared as typed (passwords are not trimmed).
 * The new password also gets the common-password check; the current one only the length rule.
 */
export const changePasswordFormSchema = z
    .object({
        currentPassword: currentPasswordFieldSchema,
        newPassword: newPasswordFormSchema,
        confirmPassword: confirmPasswordSchema,
    })
    .refine((values) => values.newPassword === values.confirmPassword, {
        message: 'auth.validation.passwordsMismatch',
        path: ['confirmPassword'],
        when: whenFieldsValid('newPassword', 'confirmPassword'),
    })
    .refine((values) => values.newPassword !== values.currentPassword, {
        message: `apiMessages.${MessageKey.AUTH_PASSWORD_UNCHANGED}`,
        path: ['newPassword'],
        when: whenFieldsValid('currentPassword', 'newPassword'),
    });

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
