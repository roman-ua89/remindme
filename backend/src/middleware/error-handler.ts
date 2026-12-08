import { Prisma } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';

import { AppError, conflict, notFound } from '../lib/errors.js';

/**
 * Prisma errors a concurrent delete can cause, mapped to client errors instead of a 500: the row a request works on was
 * removed meanwhile (P2025), or the row it points to was (P2003, e.g. a Player Done racing an account deletion).
 */
function fromPrismaError(err: unknown): AppError | null {
    if (!(err instanceof Prisma.PrismaClientKnownRequestError)) {
        return null;
    }
    if (err.code === 'P2025') {
        return notFound();
    }
    if (err.code === 'P2003') {
        return conflict('A related record no longer exists');
    }
    return null;
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
    const appError = err instanceof AppError ? err : fromPrismaError(err);

    if (appError) {
        return res.status(appError.statusCode).json({
            message: appError.message,
            messageKey: appError.messageKey,
            code: appError.code,
            errors: appError.errors,
        });
    }

    console.error(err);
    return res.status(500).json({
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
    });
}
