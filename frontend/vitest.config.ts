import { defineConfig } from 'vitest/config';

export default defineConfig({
    resolve: { tsconfigPaths: true },
    test: {
        projects: [
            // Logic tests run in Node.
            { extends: true, test: { name: 'unit', include: ['src/**/*.test.ts'] } },
            // Component tests need a DOM; see src/test/jsdom-environment.ts for why it is not the built-in `jsdom`.
            { extends: true, test: { name: 'dom', include: ['src/**/*.test.tsx'], environment: './src/test/jsdom-environment.ts' } },
        ],
    },
});
