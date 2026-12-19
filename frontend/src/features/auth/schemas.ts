import {
    forgotPasswordSchema,
    loginSchema,
    newPasswordSchema,
    registerSchema,
    resendVerificationSchema,
    resetPasswordSchema,
} from '@remindme/contracts/auth';
import type { ForgotPasswordInput, LoginInput, ResendVerificationInput } from '@remindme/contracts/auth';
import { MessageKey, messages } from '@remindme/contracts/messages';
import { z } from 'zod';

import { isCommonPassword } from '@/features/auth/utils/common-password';

export const loginFormSchema = loginSchema;

export type LoginFormValues = LoginInput;

export const forgotPasswordFormSchema = forgotPasswordSchema;

export type ForgotPasswordFormValues = ForgotPasswordInput;

export const resendVerificationFormSchema = resendVerificationSchema;

export type ResendVerificationFormValues = ResendVerificationInput;

export const confirmPasswordSchema = z.string().min(1, 'Confirm your password');

const passwordsMatch = (values: { password: string; confirmPassword: string }) => values.password === values.confirmPassword;

const PASSWORDS_MISMATCH = { message: 'Passwords do not match', path: ['confirmPassword'] };

/**
 * A password being set: create account, reset, and change in Account. The length and byte rules come from the contract, then
 * the common-password list. The list is checked only once those rules pass, so it is not loaded for a password already refused.
 * The API refuses the same passwords.
 */
export const newPasswordFormSchema = newPasswordSchema.refine(async (password) => !(await isCommonPassword(password)), {
    message: messages[MessageKey.AUTH_PASSWORD_COMMON],
    when: (payload) => payload.issues.length === 0,
});

// The password rule comes from the contract (plus the common-password check above), so the form and the API agree.
export const registerFormSchema = registerSchema
    .omit({ displayName: true, language: true })
    .extend({
        password: newPasswordFormSchema,
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

// The token comes from the reset link, not from the form.
export const resetPasswordFormSchema = resetPasswordSchema
    .omit({ token: true })
    .extend({
        password: newPasswordFormSchema,
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
