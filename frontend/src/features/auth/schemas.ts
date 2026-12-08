import { forgotPasswordSchema, loginSchema, registerSchema, resendVerificationSchema, resetPasswordSchema } from '@remindme/contracts/auth';
import type { ForgotPasswordInput, LoginInput, ResendVerificationInput } from '@remindme/contracts/auth';
import { z } from 'zod';

export const loginFormSchema = loginSchema;

export type LoginFormValues = LoginInput;

export const forgotPasswordFormSchema = forgotPasswordSchema;

export type ForgotPasswordFormValues = ForgotPasswordInput;

export const resendVerificationFormSchema = resendVerificationSchema;

export type ResendVerificationFormValues = ResendVerificationInput;

export const confirmPasswordSchema = z.string().min(1, 'Confirm your password');

const passwordsMatch = (values: { password: string; confirmPassword: string }) => values.password === values.confirmPassword;

const PASSWORDS_MISMATCH = { message: 'Passwords do not match', path: ['confirmPassword'] };

// The password rule (6–20 characters, with its messages) comes from the contract, so the form and the API always agree.
export const registerFormSchema = registerSchema
    .omit({ displayName: true })
    .extend({
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

// The token comes from the reset link, not from the form.
export const resetPasswordFormSchema = resetPasswordSchema
    .omit({ token: true })
    .extend({
        confirmPassword: confirmPasswordSchema,
    })
    .refine(passwordsMatch, PASSWORDS_MISMATCH);

export type RegisterFormValues = z.infer<typeof registerFormSchema>;

export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
