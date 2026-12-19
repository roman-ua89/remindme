import { Router, type Response } from 'express';

import {
    changePasswordSchema,
    confirmEmailChangeSchema,
    deleteAccountSchema,
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    requestEmailChangeSchema,
    resendVerificationSchema,
    resetPasswordSchema,
    updateProfileSchema,
    updateUserSettingsSchema,
    verifyEmailSchema,
    type User,
} from '@remindme/contracts/auth';
import { MessageKey, messages } from '@remindme/contracts/messages';

import { auth, optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AUTH_COOKIE_NAME, signToken } from '../../lib/jwt.js';
import { env } from '../../config/env.js';
import { SESSION_MAX_AGE_MS } from '../../config/session.js';
import {
    changePasswordUserLimiter,
    deleteAccountUserLimiter,
    emailChangeUserLimiter,
    forgotPasswordEmailLimiter,
    forgotPasswordIpLimiter,
    loginAccountLimiter,
    loginIpLimiter,
    registerLimiter,
    resendVerificationEmailLimiter,
    resendVerificationIpLimiter,
} from './auth.rate-limits.js';
import * as accountService from './account.service.js';
import * as authService from './auth.service.js';

const router = Router();

const cookieOptions = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    maxAge: SESSION_MAX_AGE_MS,
    path: '/',
};

/**
 * Re-issues this browser's session cookie for `user` with a new tokenVersion. Used after a change that bumps
 * tokenVersion, so the browser that made the change stays signed in while every other session ends. It reads nothing,
 * so it can't fail after the change has committed.
 */
function setSessionCookie(res: Response, user: Pick<User, 'id' | 'roles' | 'permissions'>, tokenVersion: number): void {
    const token = signToken({
        sub: user.id,
        roles: user.roles,
        permissions: user.permissions,
        ver: tokenVersion,
    });
    res.cookie(AUTH_COOKIE_NAME, token, cookieOptions);
}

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

router.patch('/me', auth, validate({ body: updateProfileSchema }), async (req, res, next) => {
    try {
        const user = await accountService.updateProfile(req.user!.id, req.body);
        res.json(user);
    } catch (error) {
        next(error);
    }
});

// The settings kept on the account (language). Body: any subset of { language }; returns the profile.
router.patch('/me/settings', auth, validate({ body: updateUserSettingsSchema }), async (req, res, next) => {
    try {
        const user = await authService.updateSettings(req.user!.id, req.body);
        res.json(user);
    } catch (error) {
        next(error);
    }
});

// Deletes the account and its whole library, then ends this session. Other sessions fail auth: the user row is gone.
router.delete(
    '/me',
    auth,
    deleteAccountUserLimiter,
    validate({ body: deleteAccountSchema }),
    async (req, res, next) => {
        try {
            const result = await accountService.deleteAccount(req.user!.id, req.body);
            res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
            res.json(result);
        } catch (error) {
            next(error);
        }
    },
);

// Other sessions end (tokenVersion is bumped); this browser gets a new cookie, so it stays signed in.
router.post(
    '/me/password',
    auth,
    changePasswordUserLimiter,
    validate({ body: changePasswordSchema }),
    async (req, res, next) => {
        try {
            // Read before the change, so nothing that runs after the commit can fail and leave this browser signed out.
            const profile = await authService.getCurrentUser(req.user!.id);
            const { tokenVersion, ...result } = await accountService.changePassword(req.user!.id, req.body);
            setSessionCookie(res, profile, tokenVersion);
            res.json(result);
        } catch (error) {
            next(error);
        }
    },
);

// Requests and resends share one per-account limit, so a request can't be replayed to send more mail.
router.post(
    '/me/email-change',
    auth,
    emailChangeUserLimiter,
    validate({ body: requestEmailChangeSchema }),
    async (req, res, next) => {
        try {
            const result = await accountService.requestEmailChange(req.user!.id, req.body);
            res.json(result);
        } catch (error) {
            next(error);
        }
    },
);

router.post('/me/email-change/resend', auth, emailChangeUserLimiter, async (req, res, next) => {
    try {
        const result = await accountService.resendEmailChange(req.user!.id);
        res.json(result);
    } catch (error) {
        next(error);
    }
});

router.delete('/me/email-change', auth, async (req, res, next) => {
    try {
        const result = await accountService.cancelEmailChange(req.user!.id);
        res.json(result);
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

// Opened from the new address. A browser already signed in as this user keeps its session: the change bumped
// tokenVersion, so its old cookie is stale, and the new cookie replaces it. Any other browser gets no cookie.
router.post(
    '/confirm-email-change',
    optionalAuth,
    validate({ body: confirmEmailChangeSchema }),
    async (req, res, next) => {
        try {
            const { userId, tokenVersion, ...result } = await accountService.confirmEmailChange(req.body);
            if (req.user?.id === userId) {
                setSessionCookie(res, await authService.getCurrentUser(userId), tokenVersion);
            }
            res.json(result);
        } catch (error) {
            next(error);
        }
    },
);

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
