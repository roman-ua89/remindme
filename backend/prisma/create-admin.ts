/**
 * Creates an admin account in the database that DATABASE_URL names. Production gets its admin this way, once, after the
 * deploy job has migrated it and run seed:base (step 4.8 of docs/agentic-cicd-plan.md). The email and password are typed
 * at a prompt, so they never end up in a file, the shell history or CI.
 *
 *   vercel env pull backend/.env.production.local --environment=production
 *   npm run db:create-admin -w backend          (loads backend/.env.production.local)
 *   rm backend/.env.production.local
 */
import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';

import type { PrismaClient } from '@prisma/client';
import { emailSchema, newPasswordSchema } from '@remindme/contracts/auth';
import bcrypt from 'bcrypt';

const ADMIN_ROLE_CODE = 'admin';
/** The dev seed's admin: its password is in the repo, so production must never have this account. */
const DEV_ADMIN_EMAIL = 'admin@remindme.local';
/** auth.service's BCRYPT_COST. Not imported: that module loads the app's env config, which this script doesn't need. */
const BCRYPT_COST = 12;

class CancelledError extends Error {}

/** Shows only the host and database name, never the credentials in the URL. */
function describeDatabase(databaseUrl: string): string {
    const url = URL.canParse(databaseUrl) ? new URL(databaseUrl) : null;
    if (!url || (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:')) {
        throw new Error(
            'DATABASE_URL is not a postgres:// URL. If it came from "vercel env pull", a variable marked Sensitive in ' +
                'Vercel is written as a placeholder: unmark it there and pull again.',
        );
    }
    return `${url.hostname}${url.pathname}`;
}

async function ask(question: string): Promise<string> {
    const rl = createInterface({ input: stdin, output: stdout });
    const controller = new AbortController();
    rl.on('SIGINT', () => controller.abort());
    // Ctrl+D on an empty line closes readline before the pending question rejects with its own error: a close is a cancel.
    rl.once('close', () => controller.abort());
    try {
        return await rl.question(question, { signal: controller.signal });
    } catch (error) {
        throw controller.signal.aborted ? new CancelledError() : error;
    } finally {
        rl.close();
    }
}

/**
 * A terminal escape sequence: ESC then [ or O, running to the final byte (@ to ~), which covers arrow keys, Delete and
 * Home; or ESC with the key after it (Alt+key). A lone ESC matches with nothing after it.
 */
const ESCAPE_SEQUENCE = /\u001b(?:[\[O][^@-~]*[@-~]?|.?)/g;

/** Reads a line without echoing it: raw mode hands over each key, and nothing but the final newline is written back. */
function askHidden(question: string): Promise<string> {
    return new Promise((resolve, reject) => {
        const chars: string[] = [];
        const finish = () => {
            stdin.off('data', onData);
            stdin.setRawMode(false);
            stdin.pause();
            stdout.write('\n');
        };
        const onData = (chunk: string) => {
            // Escape sequences go first, so an arrow key or Delete adds nothing. for…of walks code points, so Backspace
            // removes a whole emoji, not half of it.
            for (const char of chunk.replace(ESCAPE_SEQUENCE, '')) {
                if (char === '\r' || char === '\n') {
                    finish();
                    resolve(chars.join(''));
                    return;
                }
                if (char === '\u0003' || char === '\u0004') {
                    finish();
                    reject(new CancelledError());
                    return;
                }
                if (char === '\u007f' || char === '\b') {
                    chars.pop();
                } else if (char >= ' ') {
                    chars.push(char);
                }
            }
        };
        // Raw mode first, prompt second: a key typed as soon as the prompt shows must not reach the terminal's echo.
        stdin.setRawMode(true);
        stdin.setEncoding('utf8');
        stdin.on('data', onData);
        stdin.resume();
        stdout.write(question);
    });
}

async function askEmail(prisma: PrismaClient): Promise<string> {
    for (;;) {
        const parsed = emailSchema.safeParse(await ask('Admin email: '));
        if (!parsed.success) {
            console.error(parsed.error.issues[0]?.message ?? 'Enter a valid email');
            continue;
        }
        // Lowercased like register() does, so the account can sign in with any casing.
        const email = parsed.data.toLowerCase();
        if (email === DEV_ADMIN_EMAIL) {
            console.error(
                `${DEV_ADMIN_EMAIL} is the dev seed's admin, and its password is public. Use your own email.`,
            );
            continue;
        }
        const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (existing) {
            console.error(`${email} already has an account, and this script only creates new ones. Use another email.`);
            continue;
        }
        return email;
    }
}

async function askPassword(): Promise<string> {
    for (;;) {
        const parsed = newPasswordSchema.safeParse(await askHidden('Password (not shown): '));
        if (!parsed.success) {
            console.error(parsed.error.issues[0]?.message ?? 'Enter a valid password');
            continue;
        }
        if ((await askHidden('Repeat the password: ')) !== parsed.data) {
            console.error('The passwords do not match. Try again.');
            continue;
        }
        return parsed.data;
    }
}

async function main() {
    if (!stdin.isTTY) {
        throw new Error('Run this in a terminal: the email and password are typed at a prompt.');
    }
    // Read before @prisma/client is loaded: importing it fills a missing DATABASE_URL from backend/.env, which would
    // quietly point a forgotten production env file at the local database.
    // Only undefined means unset: an empty value is what "vercel env pull" writes for a Sensitive variable, and
    // describeDatabase explains that.
    const databaseUrl = process.env.DATABASE_URL;
    if (databaseUrl === undefined) {
        throw new Error(
            'DATABASE_URL is not set. Pull the production env file first: ' +
                'vercel env pull backend/.env.production.local --environment=production',
        );
    }
    const target = describeDatabase(databaseUrl);
    console.log(`Database: ${target}`);

    const { PrismaClient } = await import('@prisma/client');
    // The URL is passed in, so the database shown above is the one written to.
    const prisma = new PrismaClient({ datasourceUrl: databaseUrl });
    try {
        const adminRole = await prisma.role.findUnique({ where: { code: ADMIN_ROLE_CODE }, select: { id: true } });
        if (!adminRole) {
            throw new Error(
                'Role "admin" is missing: this database has not been seeded. On production the deploy job runs ' +
                    'seed:base; locally, run "npm run db:seed:base -w backend".',
            );
        }
        const devAdmin = await prisma.user.findUnique({ where: { email: DEV_ADMIN_EMAIL }, select: { id: true } });
        if (devAdmin) {
            console.warn(`Warning: this database has the dev admin ${DEV_ADMIN_EMAIL}. Production must not have it.`);
        }

        const email = await askEmail(prisma);
        const password = await askPassword();

        const answer = await ask(`Create admin ${email} in ${target}? Type "yes" to continue: `);
        if (answer.trim().toLowerCase() !== 'yes') {
            console.log('Nothing was created.');
            return;
        }

        const user = await prisma.user.create({
            data: {
                email,
                passwordHash: await bcrypt.hash(password, BCRYPT_COST),
                displayName: 'Admin',
                emailVerifiedAt: new Date(),
                userRoles: { create: { roleId: adminRole.id } },
            },
            select: { email: true },
        });
        console.log(`Created admin ${user.email}.`);
    } finally {
        await prisma.$disconnect();
    }
}

main().catch((error: unknown) => {
    if (error instanceof CancelledError) {
        console.log('\nCancelled. Nothing was created.');
    } else {
        console.error(error instanceof Error ? error.message : error);
    }
    process.exitCode = 1;
});
