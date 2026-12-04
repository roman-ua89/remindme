import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import express, { type Request, type RequestHandler } from 'express';
import { MemoryStore } from 'express-rate-limit';
import { afterEach, describe, expect, it } from 'vitest';

import { errorHandler } from '../middleware/error-handler.js';
import { bodyEmailKey, clientIpKey, createRateLimiter } from './rate-limit.js';

let server: Server | undefined;

afterEach(async () => {
    if (!server) return;
    const running = server;
    server = undefined;
    await new Promise<void>((resolve, reject) => running.close((error) => (error ? reject(error) : resolve())));
});

/** Serves POST /attempt behind the limiter; the body's `status` picks the response code. */
async function serve(limiter: RequestHandler) {
    const app = express();
    app.use(express.json());
    app.post('/attempt', limiter, (req, res) => {
        res.status(req.body?.status ?? 200).json({ ok: true });
    });
    app.use(errorHandler);

    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const { port } = server.address() as AddressInfo;

    return (body: Record<string, unknown> = {}) =>
        fetch(`http://127.0.0.1:${port}/attempt`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
}

describe('createRateLimiter', () => {
    it('lets `limit` requests through, then answers 429 in the API error shape', async () => {
        const attempt = await serve(
            createRateLimiter({
                name: 'test',
                windowMs: 60_000,
                limit: 2,
                keyGenerator: clientIpKey,
                store: new MemoryStore(),
            }),
        );

        expect((await attempt()).status).toBe(200);
        expect((await attempt()).status).toBe(200);

        const limited = await attempt();
        expect(limited.status).toBe(429);
        expect(limited.headers.get('retry-after')).toMatch(/^\d+$/);
        expect(await limited.json()).toEqual({
            message: 'Too many attempts. Please try again later.',
            messageKey: 'auth.too_many_attempts',
            code: 'TOO_MANY_REQUESTS',
        });
    });

    it('counts only failed responses when skipSuccessfulRequests is set', async () => {
        const attempt = await serve(
            createRateLimiter({
                name: 'test',
                windowMs: 60_000,
                limit: 2,
                skipSuccessfulRequests: true,
                keyGenerator: clientIpKey,
                store: new MemoryStore(),
            }),
        );

        for (let i = 0; i < 3; i++) {
            expect((await attempt({ status: 200 })).status).toBe(200);
        }
        expect((await attempt({ status: 401 })).status).toBe(401);
        expect((await attempt({ status: 401 })).status).toBe(401);
        expect((await attempt({ status: 200 })).status).toBe(429);
    });

    it('counts each key on its own', async () => {
        const attempt = await serve(
            createRateLimiter({
                name: 'test',
                windowMs: 60_000,
                limit: 1,
                keyGenerator: bodyEmailKey,
                store: new MemoryStore(),
            }),
        );

        expect((await attempt({ email: 'a@example.com' })).status).toBe(200);
        expect((await attempt({ email: 'b@example.com' })).status).toBe(200);
        expect((await attempt({ email: ' A@Example.com ' })).status).toBe(429);
    });
});

describe('bodyEmailKey', () => {
    it('trims and lowercases the email', () => {
        expect(bodyEmailKey({ body: { email: '  Foo@Example.COM ' } } as Request)).toBe('foo@example.com');
    });

    it('returns an empty string without a string email', () => {
        expect(bodyEmailKey({ body: undefined } as Request)).toBe('');
        expect(bodyEmailKey({ body: { email: 42 } } as Request)).toBe('');
    });
});

describe('clientIpKey', () => {
    it('keeps an IPv4 address as is', () => {
        expect(clientIpKey({ ip: '203.0.113.7' } as Request)).toBe('203.0.113.7');
    });

    it('groups IPv6 addresses by /56 subnet', () => {
        const key = (ip: string) => clientIpKey({ ip } as Request);

        expect(key('2001:db8:abcd:1200::1')).toBe(key('2001:db8:abcd:12ff::2'));
        expect(key('2001:db8:abcd:1200::1')).not.toBe(key('2001:db8:abcd:1300::1'));
    });
});
