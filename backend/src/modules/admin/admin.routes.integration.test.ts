import crypto from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { adminOverviewResponseSchema } from '@remindme/contracts/admin';
import bcrypt from 'bcrypt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { AUTH_COOKIE_NAME } from '../../lib/jwt.js';
import { prisma } from '../../lib/prisma.js';

/*
 * Runs the real app over HTTP against the real database (npm run test:integration). It checks what the service tests
 * can't: GET /admin/overview is closed to anonymous callers and to users without users:manage, and an admin gets a
 * body that matches the contract. Both users are created here with unique emails and removed at the end, so the suite
 * can run on the dev database.
 */

const PASSWORD = 'admin-overview-pass';
const runId = crypto.randomUUID().slice(0, 8);
const userEmail = `admin-overview-user-${runId}@integration.test`;
const adminEmail = `admin-overview-admin-${runId}@integration.test`;

let server: Server;
let baseUrl: string;
const createdUserIds: string[] = [];

/** The `remindme_token=…` pair from a response's Set-Cookie, or null when the response set none. */
function sessionCookie(response: Response): string | null {
    const header = response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${AUTH_COOKIE_NAME}=`));
    return header ? header.split(';')[0] : null;
}

async function createUser(email: string, roleCode: string): Promise<void> {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: roleCode } });
    const user = await prisma.user.create({
        data: {
            email,
            passwordHash: await bcrypt.hash(PASSWORD, 4),
            emailVerifiedAt: new Date(),
            userRoles: { create: { roleId: role.id } },
        },
    });
    createdUserIds.push(user.id);
}

async function signIn(email: string): Promise<string> {
    const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: PASSWORD }),
    });
    expect(response.status).toBe(200);
    const cookie = sessionCookie(response);
    expect(cookie).not.toBeNull();
    return cookie!;
}

async function getOverview(cookie?: string): Promise<Response> {
    return fetch(`${baseUrl}/admin/overview`, {
        headers: { 'X-Timezone': 'UTC', ...(cookie ? { Cookie: cookie } : {}) },
    });
}

beforeAll(async () => {
    await createUser(userEmail, 'user');
    await createUser(adminEmail, 'admin');

    const app = await createApp();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});

afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    await prisma.$disconnect();
});

describe('GET /admin/overview (HTTP)', () => {
    it('answers 401 without a session cookie', async () => {
        const response = await getOverview();

        expect(response.status).toBe(401);
    });

    it('answers 403 for a signed-in user without users:manage', async () => {
        const cookie = await signIn(userEmail);

        const response = await getOverview(cookie);

        expect(response.status).toBe(403);
    });

    it('answers 200 with the overview for an admin, matching the contract', async () => {
        const cookie = await signIn(adminEmail);

        const response = await getOverview(cookie);

        expect(response.status).toBe(200);
        const body = adminOverviewResponseSchema.parse(await response.json());
        expect(body.dailyActiveUsers).toHaveLength(30);
        expect(body.playerTime.days).toHaveLength(30);
    });
});
