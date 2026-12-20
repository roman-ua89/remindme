import { z } from 'zod'

export const emailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .max(100, 'Email must be 100 characters or less')
  .email('Enter a valid email')

export const PASSWORD_MIN_LENGTH = 6
export const PASSWORD_MAX_LENGTH = 20
/**
 * bcrypt reads only the first 72 bytes of a password and ignores the rest. Zod counts code points, and a code point
 * takes up to 4 bytes in UTF-8: 20 letters of any alphabet fit (at most 60 bytes), but 20 emoji are 80. The byte
 * check makes every character of an accepted password count.
 */
const BCRYPT_MAX_BYTES = 72

/** The length rule for every password the app checks: the one being set, and the one typed to sign in or to confirm a change. */
const passwordLengthSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH, `Password must be ${PASSWORD_MAX_LENGTH} characters or less`)

/** A password being set (register, reset, change). The API also rejects common passwords; that list is not in contracts. */
export const newPasswordSchema = passwordLengthSchema.refine(
  (password) => new TextEncoder().encode(password).length <= BCRYPT_MAX_BYTES,
  'Password is too long: emoji count as more than one character',
)

/** The interface languages the app has. Stored on the account as `users.language`. */
export const languageSchema = z.enum(['uk', 'en'], 'Choose Ukrainian or English')
export type Language = z.infer<typeof languageSchema>
export const DEFAULT_LANGUAGE: Language = 'uk'

export const registerSchema = z.object({
  email: emailSchema,
  password: newPasswordSchema,
  displayName: z.string().min(1).max(100).optional(),
  /** The language shown at sign-up. Missing means DEFAULT_LANGUAGE. */
  language: languageSchema.optional(),
})

/**
 * Sign-in and the current-password fields use the length rule only. They just match the stored hash, so the bytes check
 * and the common-password list (backend) are not applied: a check there could lock out an existing account.
 */
const currentPasswordSchema = passwordLengthSchema

export const loginSchema = z.object({
  email: emailSchema,
  password: currentPasswordSchema,
})

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: newPasswordSchema,
})

export const verifyEmailSchema = z.object({
  token: z.string().min(1),
})

export const resendVerificationSchema = z.object({
  email: emailSchema,
})

/** An empty display name is stored as null, so "no name" has one representation. */
export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .max(100, 'Display name must be 100 characters or less')
    .transform((value) => value || null),
})

/** The settings kept on the account. Each one is a key here; PATCH /auth/me/settings takes any subset of them. */
export const userSettingsSchema = z.object({
  language: languageSchema,
})

/** A partial update: at least one setting has to be sent. */
export const updateUserSettingsSchema = userSettingsSchema
  .partial()
  .refine((settings) => Object.values(settings).some((value) => value !== undefined), 'Send at least one setting')

export const requestEmailChangeSchema = z.object({
  newEmail: emailSchema,
  currentPassword: currentPasswordSchema,
})

/** Deleting the account asks for the password and the account email typed out, so it can't happen by a stray click. */
export const deleteAccountSchema = z.object({
  currentPassword: currentPasswordSchema,
  confirmEmail: z.string().trim().min(1, 'Type your email to confirm').max(100, 'Email must be 100 characters or less'),
})

/** Changing the password asks for the current one; the new one follows the same rules as a password being set. */
export const changePasswordSchema = z.object({
  currentPassword: currentPasswordSchema,
  newPassword: newPasswordSchema,
})

export const confirmEmailChangeSchema = z.object({
  token: z.string().min(1),
})

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  emailVerified: z.boolean(),
  /** When the account was created, as an ISO 8601 string. */
  createdAt: z.string(),
  /** The address that a pending email change will switch to, or null when no change is waiting for its link. */
  pendingEmail: z.string().nullable(),
  settings: userSettingsSchema,
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
})

/**
 * The answer of an auth action that only confirms something. `message` is the English text; `messageKey` is the key of
 * the same message in MessageKey (messages.ts), which the frontend translates.
 */
export const authMessageSchema = z.object({
  message: z.string(),
  messageKey: z.string(),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
export type UserSettings = z.infer<typeof userSettingsSchema>
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>
export type RequestEmailChangeInput = z.infer<typeof requestEmailChangeSchema>
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ConfirmEmailChangeInput = z.infer<typeof confirmEmailChangeSchema>
export type User = z.infer<typeof userSchema>
export type AuthMessage = z.infer<typeof authMessageSchema>
