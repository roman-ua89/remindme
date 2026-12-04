import { Router } from 'express';

import {
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resendVerificationSchema,
    resetPasswordSchema,
    verifyEmailSchema,
} from '@remindme/contracts/auth';
import { MessageKey, messages } from '@remindme/contracts/messages';

import { auth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AUTH_COOKIE_NAME } from '../../lib/jwt.js';
import { env } from '../../config/env.js';
import { SESSION_MAX_AGE_MS } from '../../config/session.js';
import {
    forgotPasswordEmailLimiter,
    forgotPasswordIpLimiter,
    loginAccountLimiter,
    loginIpLimiter,
    registerLimiter,
    resendVerificationEmailLimiter,
    resendVerificationIpLimiter,
} from './auth.rate-limits.js';
import * as authService from './auth.service.js';

const router = Router();

const cookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
};

// No cookie: the new account signs in with its password once the link in its verification email is opened.
router.post('/register', registerLimiter, validate({ body: registerSchema }), async (req, res, next) => {
    try {
        const result = await authService.register(req.body);
        res.status(201).json(result);
    } catch (error) {
        next(error);
    }
});

router.post('/login', loginIpLimiter, loginAccountLimiter, validate({ body: loginSchema }), async (req, res, next) => {
    try {
        const { user, token } = await authService.login(req.body);
        res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
        res.json(user);
    } catch (error) {
        next(error);
    }
});

router.post('/logout', (_req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    res.json({
        message: messages[MessageKey.AUTH_LOGGED_OUT],
        messageKey: MessageKey.AUTH_LOGGED_OUT,
    });
});

router.post('/logout-all', auth, async (req, res, next) => {
    try {
        const result = await authService.logoutEverywhere(req.user!.id);
        res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
        res.json(result);
    } catch (error) {
        next(error);
    }
});

router.get('/me', auth, async (req, res, next) => {
    try {
        const user = await authService.getCurrentUser(req.user!.id);
        res.json(user);
    } catch (error) {
        next(error);
    }
});

router.post(
    '/forgot-password',
    forgotPasswordIpLimiter,
    forgotPasswordEmailLimiter,
    validate({ body: forgotPasswordSchema }),
    async (req, res, next) => {
        try {
            const result = await authService.forgotPassword(req.body);
            res.json(result);
        } catch (error) {
            next(error);
        }
    },
);

router.post('/reset-password', validate({ body: resetPasswordSchema }), async (req, res, next) => {
    try {
        const result = await authService.resetPassword(req.body);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

// A valid link only verifies the email. No cookie: the user then signs in with their password.
router.post('/verify-email', validate({ body: verifyEmailSchema }), async (req, res, next) => {
    try {
        const result = await authService.verifyEmail(req.body);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

// For guests: an unverified account cannot sign in, so the check-email view asks by email.
router.post(
    '/resend-verification',
    resendVerificationIpLimiter,
    resendVerificationEmailLimiter,
    validate({ body: resendVerificationSchema }),
    (req, res) => {
        res.json(authService.resendVerification(req.body));
    },
);

export const authRoutes = router;
