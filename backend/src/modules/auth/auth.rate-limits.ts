import type { Request } from 'express';

import { bodyEmailKey, clientIpKey, createRateLimiter } from '../../lib/rate-limit.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The signed-in user's id, so a limit follows the account rather than the address. Falls back to the IP if `auth` did not run. */
export function userKey(req: Request) {
    return req.user?.id ?? clientIpKey(req);
}

/*
 * Login counts failed attempts only, so a correct password never uses one up.
 * - Per IP: stops one address from trying passwords across many accounts.
 * - Per IP + email: stops guessing one account's password, without letting a stranger lock its owner out from elsewhere.
 */
export const loginIpLimiter = createRateLimiter({
    name: 'login-ip',
    windowMs: 15 * MINUTE,
    limit: 20,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => clientIpKey(req),
});

export const loginAccountLimiter = createRateLimiter({
    name: 'login-account',
    windowMs: 15 * MINUTE,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => `${clientIpKey(req)}|${bodyEmailKey(req)}`,
});

/** Every attempt counts, created or not. */
export const registerLimiter = createRateLimiter({
    name: 'register-ip',
    windowMs: HOUR,
    limit: 10,
    keyGenerator: (req) => clientIpKey(req),
});

/*
 * Forgot-password and resend-verification can each send an email, so they are capped per address as well as per IP:
 * many IPs still can't flood one inbox. The 429 does not depend on whether the account exists, so it reveals nothing
 * about who is registered.
 */
export const forgotPasswordIpLimiter = createRateLimiter({
    name: 'forgot-ip',
    windowMs: HOUR,
    limit: 10,
    keyGenerator: (req) => clientIpKey(req),
});

export const forgotPasswordEmailLimiter = createRateLimiter({
    name: 'forgot-email',
    windowMs: HOUR,
    limit: 5,
    keyGenerator: (req) => bodyEmailKey(req) || clientIpKey(req),
});

export const resendVerificationIpLimiter = createRateLimiter({
    name: 'resend-ip',
    windowMs: HOUR,
    limit: 10,
    keyGenerator: (req) => clientIpKey(req),
});

export const resendVerificationEmailLimiter = createRateLimiter({
    name: 'resend-email',
    windowMs: HOUR,
    limit: 5,
    keyGenerator: (req) => bodyEmailKey(req) || clientIpKey(req),
});

/*
 * Email-change requests and resends each send a mail, so they share one budget per account: 5 an hour across both,
 * whatever the IP. Mounted after `auth`, so the key is the signed-in user.
 */
export const emailChangeUserLimiter = createRateLimiter({
    name: 'email-change-user',
    windowMs: HOUR,
    limit: 5,
    keyGenerator: (req) => userKey(req),
});

/*
 * Account deletion checks the password, so wrong attempts are capped per account like login. A success deletes the
 * account, so only failures count.
 */
export const deleteAccountUserLimiter = createRateLimiter({
    name: 'delete-account-user',
    windowMs: 15 * MINUTE,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => userKey(req),
});

/*
 * Password change checks the current password, so wrong attempts are capped per account like login and account deletion.
 * A success changes the password and signs out the other sessions, so only failures count.
 */
export const changePasswordUserLimiter = createRateLimiter({
    name: 'change-password-user',
    windowMs: 15 * MINUTE,
    limit: 5,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => userKey(req),
});
