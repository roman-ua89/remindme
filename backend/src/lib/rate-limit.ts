import { createHash } from 'node:crypto';

import type { Request, RequestHandler } from 'express';
import { ipKeyGenerator, rateLimit, type IncrementResponse, type Options, type Store } from 'express-rate-limit';

import { tooManyRequests } from './errors.js';
import { prisma } from './prisma.js';

/** Share of increments that also delete expired buckets, so the table doesn't grow forever. */
const PRUNE_PROBABILITY = 0.01;

/**
 * Fixed-window hit counters in Postgres (`rate_limit_buckets`).
 * The API runs as Vercel functions, each with its own memory, so the default MemoryStore would let a client
 * spread attempts across instances; a shared table counts them all. Time comes from the database clock.
 */
export class PrismaRateLimitStore implements Store {
    /** Counts are shared across instances, not kept in this process. */
    readonly localKeys = false;
    private windowMs = 60_000;

    /** `prefix` is the limiter's name: it keeps each limiter's counters apart in the shared table. */
    constructor(readonly prefix: string) {}

    init(options: Options) {
        this.windowMs = options.windowMs;
    }

    async increment(key: string): Promise<IncrementResponse> {
        const rows = await prisma.$queryRaw<Array<{ hits: number; reset_at: Date }>>`
            INSERT INTO rate_limit_buckets (key, hits, reset_at)
            VALUES (${this.bucketKey(key)}, 1, now() + ${this.windowMs}::integer * interval '1 millisecond')
            ON CONFLICT (key) DO UPDATE SET
                hits = CASE WHEN rate_limit_buckets.reset_at <= now() THEN 1 ELSE rate_limit_buckets.hits + 1 END,
                reset_at = CASE
                    WHEN rate_limit_buckets.reset_at <= now() THEN EXCLUDED.reset_at
                    ELSE rate_limit_buckets.reset_at
                END
            RETURNING hits, reset_at`;

        if (Math.random() < PRUNE_PROBABILITY) {
            await this.pruneExpired();
        }

        return { totalHits: rows[0].hits, resetTime: rows[0].reset_at };
    }

    async decrement(key: string) {
        await prisma.$executeRaw`
            UPDATE rate_limit_buckets SET hits = hits - 1
            WHERE key = ${this.bucketKey(key)} AND hits > 0 AND reset_at > now()`;
    }

    async resetKey(key: string) {
        await prisma.rateLimitBucket.deleteMany({ where: { key: this.bucketKey(key) } });
    }

    /** Never stores the raw key: it can hold an email address. */
    private bucketKey(key: string) {
        return `${this.prefix}:${createHash('sha256').update(key).digest('hex')}`;
    }

    private async pruneExpired() {
        try {
            await prisma.$executeRaw`DELETE FROM rate_limit_buckets WHERE reset_at <= now()`;
        } catch (error) {
            // Cleanup only: a failed prune must not fail the request it rode on.
            console.error('rate-limit: failed to prune expired buckets', error);
        }
    }
}

export type RateLimiterOptions = {
    /** Unique per limiter; names its counters in the store and its `RateLimit` header policy. */
    name: string;
    windowMs: number;
    /** Requests allowed per key per window; the next one gets 429. */
    limit: number;
    keyGenerator: (req: Request) => string;
    /** Count only failed responses (status >= 400), e.g. wrong passwords. */
    skipSuccessfulRequests?: boolean;
    /** Defaults to Postgres; tests pass a MemoryStore. */
    store?: Store;
};

/** A limiter whose 429 goes through the error handler, so it has the usual `{ message, messageKey, code }` shape. */
export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
    return rateLimit({
        windowMs: options.windowMs,
        limit: options.limit,
        keyGenerator: options.keyGenerator,
        skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
        store: options.store ?? new PrismaRateLimitStore(options.name),
        identifier: options.name,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: (_req, _res, next) => next(tooManyRequests()),
    });
}

/** The client's IP (needs `trust proxy`, see app.ts). IPv6 is grouped by /56 so one host can't rotate through its range. */
export function clientIpKey(req: Request) {
    return ipKeyGenerator(req.ip ?? 'unknown');
}

/** The body's email normalized as the auth service stores it, or '' if missing. Limiters run before validate(). */
export function bodyEmailKey(req: Request) {
    const email: unknown = req.body?.email;
    return typeof email === 'string' ? email.trim().toLowerCase() : '';
}
