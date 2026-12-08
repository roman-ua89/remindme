import { Prisma } from '@prisma/client';
import type { Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { notFound } from '../lib/errors.js';
import { errorHandler } from './error-handler.js';

function createResponse() {
    const res = { status: vi.fn(), json: vi.fn() };
    res.status.mockReturnValue(res);
    res.json.mockReturnValue(res);
    return res;
}

function run(err: unknown) {
    const res = createResponse();
    errorHandler(err, {} as Request, res as unknown as Response, vi.fn());
    return res;
}

const prismaError = (code: string) =>
    new Prisma.PrismaClientKnownRequestError('Prisma failed', { code, clientVersion: 'test' });

describe('errorHandler', () => {
    it('answers an AppError with its status and body', () => {
        const res = run(notFound('Entity not found'));

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'Entity not found', code: 'NOT_FOUND' }),
        );
    });

    it('answers 404 when the row a request works on was deleted meanwhile (P2025)', () => {
        const res = run(prismaError('P2025'));

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'NOT_FOUND' }));
    });

    it('answers 409 when a row it points to was deleted meanwhile (P2003)', () => {
        const res = run(prismaError('P2003'));

        expect(res.status).toHaveBeenCalledWith(409);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ code: 'CONFLICT', message: 'A related record no longer exists' }),
        );
    });

    it('answers 500 for any other error', () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});

        expect(run(prismaError('P2002')).status).toHaveBeenCalledWith(500);
        expect(run(new Error('boom')).status).toHaveBeenCalledWith(500);
    });
});
