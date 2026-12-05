import crypto from 'node:crypto';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import bcrypt from 'bcrypt';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { createApp } from '../../app.js';
import { AUTH_COOKIE_NAME } from '../../lib/jwt.js';
import { prisma } from '../../lib/prisma.js';

/*
 * Runs the real app over HTTP against the real database (npm run test:integration). It proves what the service tests
 * can't: POST /auth/me/password re-issues the cookie of the browser that made the change, and every other session,
 * including that browser's old cookie, stops working. The user is created here with a unique email and removed at the
 * end, so the suite can run on the dev database.
 */

const PASSWORD = 'route-password';
const NEW_PASSWORD = 'route-new-pass';
const runId = crypto.randomUUID().slice(0, 8);
const email = `change-password-route-${runId}@integration.test`;

let server: Server;
let baseUrl: string;
let userId: string;

/** The `remindme_token=…` pair from a response's Set-Cookie, or null when the response set none. */
function sessionCookie(response: Response): string | null {
    const header = response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${AUTH_COOKIE_NAME}=`));
    return header ? header.split(';')[0] : null;
}

async function login(password: string): Promise<Response> {
    return fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });
}

/** Signs in and returns the session cookie, so each call stands for another browser. */
async function signIn(password: string): Promise<string> {
    const response = await login(password);
    expect(response.status).toBe(200);
    const cookie = sessionCookie(response);
    expect(cookie).not.toBeNull();
    return cookie!;
}

async function getMe(cookie: string): Promise<Response> {
    return fetch(`${baseUrl}/auth/me`, { headers: { Cookie: cookie } });
}

async function changePassword(cookie: string, body: { currentPassword: string; newPassword: string }) {
    return fetch(`${baseUrl}/auth/me/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify(body),
    });
}

beforeAll(async () => {
    const role = await prisma.role.findUniqueOrThrow({ where: { code: 'user' } });
    const user = await prisma.user.create({
        data: {
            email,
            passwordHash: await bcrypt.hash(PASSWORD, 4),
            emailVerifiedAt: new Date(),
            userRoles: { create: { roleId: role.id } },
        },
    });
    userId = user.id;

    const app = await createApp();
    server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
});

afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
});

describe('POST /auth/me/password (HTTP)', () => {
    it('keeps the browser that made the change signed in with a new cookie and ends every other session', async () => {
        const thisBrowser = await signIn(PASSWORD);
        const otherBrowser = await signIn(PASSWORD);

        const response = await changePassword(thisBrowser, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });

        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({ messageKey: 'auth.password_changed' });
        const renewed = sessionCookie(response);
        expect(renewed).not.toBeNull();
        expect(renewed).not.toBe(thisBrowser);

        // The renewed cookie works; the old cookie of this browser and the other browser's cookie no longer do.
        const me = await getMe(renewed!);
        expect(me.status).toBe(200);
        expect(await me.json()).toMatchObject({ id: userId, email });
        expect((await getMe(thisBrowser)).status).toBe(401);
        expect((await getMe(otherBrowser)).status).toBe(401);

        // Only the new password signs in now.
        expect((await login(PASSWORD)).status).toBe(401);
        expect((await login(NEW_PASSWORD)).status).toBe(200);
    });

    it('answers a wrong current password with a 422 field error, sets no cookie, and keeps the session', async () => {
        const browser = await signIn(NEW_PASSWORD);

        const response = await changePassword(browser, {
            currentPassword: 'not-the-password',
            newPassword: 'another-pass',
        });

        expect(response.status).toBe(422);
        expect(await response.json()).toMatchObject({ errors: [{ field: 'currentPassword' }] });
        expect(sessionCookie(response)).toBeNull();
        expect((await getMe(browser)).status).toBe(200);
    });

    it('answers 401 without a session cookie', async () => {
        const response = await fetch(`${baseUrl}/auth/me/password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword: NEW_PASSWORD, newPassword: 'another-pass' }),
        });

        expect(response.status).toBe(401);
    });
});
