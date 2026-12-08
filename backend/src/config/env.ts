import { z } from 'zod';

import { SESSION_MAX_AGE_JWT } from './session.js';

export const envSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
        PORT: z.coerce.number().int().positive().default(3000),
        DATABASE_URL: z.string().min(1),
        JWT_SECRET: z.string().min(16),
        JWT_EXPIRES_IN: z.string().default(SESSION_MAX_AGE_JWT),
        DIRECT_URL: z.string().min(1).optional(),
        CORS_ORIGIN: z.string().url().optional(),
        UPLOAD_DIR: z.string().default('./uploads'),
        MAX_UPLOAD_BYTES: z.coerce.number().int().positive().default(4_194_304),
        STORAGE_DRIVER: z.enum(['local', 'vercel-blob']).default('local'),
        BLOB_READ_WRITE_TOKEN: z.string().optional(),
        MAIL_DRIVER: z.enum(['console', 'mailpit', 'resend']).default('console'),
        MAIL_FROM: z.string().min(1).default('RemindMe <onboarding@resend.dev>'),
        RESEND_API_KEY: z.string().optional(),
        /** Mailpit base URL for MAIL_DRIVER=mailpit (local dev inbox, see docker-compose.yml). */
        MAILPIT_URL: z.string().url().default('http://localhost:8025'),
        /** Public web app origin; emailed links (password reset) are built from it. */
        APP_URL: z.string().url().default('http://localhost:5173'),
        APP_COMMIT_SHA: z.string().default('local'),
    })
    .superRefine((value, ctx) => {
        if (value.STORAGE_DRIVER === 'vercel-blob' && !value.BLOB_READ_WRITE_TOKEN) {
            ctx.addIssue({
                code: 'custom',
                path: ['BLOB_READ_WRITE_TOKEN'],
                message: 'BLOB_READ_WRITE_TOKEN is required when STORAGE_DRIVER is vercel-blob',
            });
        }
        if (value.MAIL_DRIVER === 'resend' && !value.RESEND_API_KEY) {
            ctx.addIssue({
                code: 'custom',
                path: ['RESEND_API_KEY'],
                message: 'RESEND_API_KEY is required when MAIL_DRIVER is resend',
            });
        }
        // console logs whole emails, raw reset and verification tokens included; mailpit is a local inbox.
        if (value.NODE_ENV === 'production' && value.MAIL_DRIVER !== 'resend') {
            ctx.addIssue({
                code: 'custom',
                path: ['MAIL_DRIVER'],
                message: 'MAIL_DRIVER must be resend when NODE_ENV is production',
            });
        }
    });

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
        console.error('Invalid environment variables:', result.error.flatten().fieldErrors);
        process.exit(1);
    }
    return result.data;
}

export const env = loadEnv();
