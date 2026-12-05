import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        // Only the sources: `npm run build` compiles the tests into dist/ too, and those stale copies must not run.
        include: ['src/**/*.test.ts'],
        // Integration tests need a database; they run with `npm run test:integration` (vitest.integration.config.ts).
        exclude: [...configDefaults.exclude, 'src/**/*.integration.test.ts'],
    },
});
