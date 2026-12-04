import type { NextFunction, Request, Response } from 'express';

import { unauthorized } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
import { MessageKey } from '@remindme/contracts/messages';
import { AUTH_COOKIE_NAME, verifyToken, type JwtPayload } from '../lib/jwt.js';

export type AuthUser = {
    id: string;
    roles: string[];
    permissions: string[];
};

declare global {
    namespace Express {
        interface Request {
            user?: AuthUser;
        }
    }
}

function readToken(req: Request): string | undefined {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    return typeof token === 'string' && token ? token : undefined;
}

/**
 * Verifies the token, then checks the account is still active and the token's `ver` matches the user's tokenVersion
 * (a password reset bumps it). Returns null when the session is not valid. Database errors are thrown.
 */
async function loadSessionUser(token: string): Promise<AuthUser | null> {
    let payload: JwtPayload;
    try {
        payload = verifyToken(token);
    } catch {
        return null;
    }

    const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { tokenVersion: true, isActive: true },
    });

    // Tokens issued before tokenVersion existed carry no `ver`; they count as version 0.
    if (!user || !user.isActive || user.tokenVersion !== (payload.ver ?? 0)) {
        return null;
    }

    return {
        id: payload.sub,
        roles: payload.roles,
        permissions: payload.permissions,
    };
}

export async function auth(req: Request, _res: Response, next: NextFunction) {
    const token = readToken(req);
    if (!token) {
        return next(unauthorized());
    }

    try {
        const user = await loadSessionUser(token);
        if (!user) {
            return next(unauthorized(MessageKey.AUTH_INVALID_SESSION));
        }
        req.user = user;
    } catch (error) {
        return next(error);
    }

    next();
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
    const token = readToken(req);
    if (!token) {
        return next();
    }

    try {
        const user = await loadSessionUser(token);
        if (user) {
            req.user = user;
        }
    } catch (error) {
        return next(error);
    }

    // An invalid session is ignored for optional auth, as before.
    next();
}
