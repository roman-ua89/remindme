import { defineConfig } from 'vitest/config';

/**
 * Integration tests: run against a real, migrated and base-seeded PostgreSQL (`DATABASE_URL`, from `.env` locally).
 * Kept out of `npm test` so the unit suite needs no database.
 */
export default defineConfig({
    test: {
        include: ['src/**/*.integration.test.ts'],
        setupFiles: ['dotenv/config'],
        // The files share one database; run them one at a time.
        fileParallelism: false,
        testTimeout: 30_000,
    },
});
