import { bodyEmailKey, clientIpKey, createRateLimiter } from '../../lib/rate-limit.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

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
