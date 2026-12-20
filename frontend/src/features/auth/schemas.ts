import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@remindme/contracts/auth';
import { MessageKey } from '@remindme/contracts/messages';
import { z } from 'zod';

import { isCommonPassword } from '@/features/auth/utils/common-password';

/*
 * The rules below repeat @remindme/contracts/auth on purpose. The contract's messages are English text, and a form can only
 * translate messages that are translation keys. The API still checks the contract, so keep these rules in step with it.
 */

/** bcrypt reads only the first 72 bytes of a password (see the contract). */
const BCRYPT_MAX_BYTES = 72;

export const EMAIL_MAX_LENGTH = 100;

/** A trimmed email address. Its messages are translation keys. */
export const emailFieldSchema = z
    .string()
    .trim()
    .min(1, 'auth.validation.emailRequired')
    .max(EMAIL_MAX_LENGTH, 'auth.validation.emailTooLong')
    .email('auth.validation.emailInvalid');

/** The length rule for a password that is typed to sign in or to confirm a change (not checked for bytes or common passwords). */
export const currentPasswordFieldSchema = z
    .string()
    .min(PASSWORD_MIN_LENGTH, 'auth.validation.passwordTooShort')
    .max(PASSWORD_MAX_LENGTH, 'auth.validation.passwordTooLong');

export const loginFormSchema = z.object({
    email: emailFieldSchema,
    password: currentPasswordFieldSchema,
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const forgotPasswordFormSchema = z.object({
    email: emailFieldSchema,
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

export const resendVerificationFormSchema = z.object({
    email: emailFieldSchema,
});

export type ResendVerificationFormValues = z.infer<typeof resendVerificationFormSchema>;

export const confirmPasswordSchema = z.string().min(1, 'auth.validation.confirmPasswordRequired');

const passwordsMatch = (values: { password: string; confirmPassword: string }) => values.password === values.confirmPassword;

const PASSWORDS_MISMATCH = { message: 'auth.validation.passwordsMismatch', path: ['confirmPassword'] };

/**
 * A password being set: create account, reset, and change in Account. The length and byte rules come first, then the
 * common-password list. The list is checked only once those rules pass, so it is not loaded for a password already refused.
 * The API refuses the same passwords.
 */
export const newPasswordFormSchema = currentPasswordFieldSchema
    .refine((password) => new TextEncoder().encode(password).length <= BCRYPT_MAX_BYTES, 'auth.validation.passwordTooLongBytes')
    .refine(async (password) => !(await isCommonPassword(password)), {
        message: `apiMessages.${MessageKey.AUTH_PASSWORD_COMMON}`,
        when: (payload) => payload.issues.length === 0,
    });

export const registerFormSchema = z
    .object({
        email: emailFieldSchema,
        password: newPasswordFormSchema,
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

export const resetPasswordFormSchema = z
    .object({
        password: newPasswordFormSchema,
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
