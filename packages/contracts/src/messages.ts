export const MessageKey = {
  AUTH_UNAUTHORIZED: 'auth.unauthorized',
  AUTH_INVALID_CREDENTIALS: 'auth.invalid_credentials',
  AUTH_INVALID_SESSION: 'auth.invalid_session',
  AUTH_EMAIL_ALREADY_REGISTERED: 'auth.email_already_registered',
  AUTH_REGISTERED: 'auth.registered',
  AUTH_DEFAULT_ROLE_NOT_CONFIGURED: 'auth.default_role_not_configured',
  AUTH_INVALID_RESET_TOKEN: 'auth.invalid_reset_token',
  AUTH_LOGGED_OUT: 'auth.logged_out',
  AUTH_LOGGED_OUT_EVERYWHERE: 'auth.logged_out_everywhere',
  AUTH_PASSWORD_RESET: 'auth.password_reset',
  AUTH_PASSWORD_CHANGED: 'auth.password_changed',
  AUTH_PASSWORD_UNCHANGED: 'auth.password_unchanged',
  AUTH_PASSWORD_COMMON: 'auth.password_common',
  AUTH_RESET_EMAIL_SENT: 'auth.reset_email_sent',
  AUTH_INVALID_VERIFICATION_TOKEN: 'auth.invalid_verification_token',
  AUTH_EMAIL_VERIFIED: 'auth.email_verified',
  AUTH_EMAIL_ALREADY_VERIFIED: 'auth.email_already_verified',
  AUTH_VERIFICATION_EMAIL_SENT: 'auth.verification_email_sent',
  AUTH_TOO_MANY_ATTEMPTS: 'auth.too_many_attempts',
  AUTH_INVALID_CURRENT_PASSWORD: 'auth.invalid_current_password',
  AUTH_EMAIL_UNCHANGED: 'auth.email_unchanged',
  AUTH_EMAIL_CHANGE_SENT: 'auth.email_change_sent',
  AUTH_EMAIL_CHANGE_CANCELLED: 'auth.email_change_cancelled',
  AUTH_EMAIL_CHANGED: 'auth.email_changed',
  AUTH_INVALID_EMAIL_CHANGE_TOKEN: 'auth.invalid_email_change_token',
  AUTH_CONFIRM_EMAIL_MISMATCH: 'auth.confirm_email_mismatch',
  AUTH_LAST_ADMIN: 'auth.last_admin',
  AUTH_ACCOUNT_DELETED: 'auth.account_deleted',
} as const

export type MessageKeyValue = (typeof MessageKey)[keyof typeof MessageKey]

export const messages = {
  [MessageKey.AUTH_UNAUTHORIZED]: 'Unauthorized',
  [MessageKey.AUTH_INVALID_CREDENTIALS]: 'Invalid email or password',
  [MessageKey.AUTH_INVALID_SESSION]: 'Invalid or expired session',
  [MessageKey.AUTH_EMAIL_ALREADY_REGISTERED]: 'Email is already registered',
  [MessageKey.AUTH_REGISTERED]:
    'Account created. Open the link we emailed you to verify your email, then sign in.',
  [MessageKey.AUTH_DEFAULT_ROLE_NOT_CONFIGURED]:
    'Default user role is not configured',
  [MessageKey.AUTH_INVALID_RESET_TOKEN]: 'Invalid or expired reset token',
  [MessageKey.AUTH_LOGGED_OUT]: 'Logged out',
  [MessageKey.AUTH_LOGGED_OUT_EVERYWHERE]: 'Logged out on all devices',
  [MessageKey.AUTH_PASSWORD_RESET]: 'Password has been reset',
  [MessageKey.AUTH_PASSWORD_CHANGED]: 'Password changed. Other devices were signed out.',
  [MessageKey.AUTH_PASSWORD_UNCHANGED]: 'New password must be different from the current one',
  [MessageKey.AUTH_PASSWORD_COMMON]: 'This password is too common. Choose a different one.',
  [MessageKey.AUTH_RESET_EMAIL_SENT]:
    'If the email exists, a reset link has been sent',
  [MessageKey.AUTH_INVALID_VERIFICATION_TOKEN]:
    'Invalid or expired verification token',
  [MessageKey.AUTH_EMAIL_VERIFIED]: 'Email verified. Sign in to continue.',
  [MessageKey.AUTH_EMAIL_ALREADY_VERIFIED]:
    'Email already verified. Sign in to continue.',
  [MessageKey.AUTH_VERIFICATION_EMAIL_SENT]:
    'If the email is waiting for verification, a new link has been sent',
  [MessageKey.AUTH_TOO_MANY_ATTEMPTS]:
    'Too many attempts. Please try again later.',
  [MessageKey.AUTH_INVALID_CURRENT_PASSWORD]: 'Current password is incorrect',
  [MessageKey.AUTH_EMAIL_UNCHANGED]: 'That is already your email address',
  [MessageKey.AUTH_EMAIL_CHANGE_SENT]: 'Confirmation link sent to the new email address',
  [MessageKey.AUTH_EMAIL_CHANGE_CANCELLED]: 'Email change cancelled',
  [MessageKey.AUTH_EMAIL_CHANGED]: 'Email address changed',
  [MessageKey.AUTH_INVALID_EMAIL_CHANGE_TOKEN]: 'Invalid or expired email change link',
  [MessageKey.AUTH_CONFIRM_EMAIL_MISMATCH]: 'Type your email exactly as shown',
  [MessageKey.AUTH_LAST_ADMIN]:
    'You are the only admin. Make another user an admin before deleting your account.',
  [MessageKey.AUTH_ACCOUNT_DELETED]: 'Your account has been deleted',
} satisfies Record<MessageKeyValue, string>
