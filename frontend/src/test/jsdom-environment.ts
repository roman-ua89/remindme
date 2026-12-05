import { JSDOM } from 'jsdom';
import { populateGlobal } from 'vitest/runtime';
import type { Environment } from 'vitest/runtime';

/**
 * A browser-like DOM for component tests: vitest.config.ts runs every `*.test.tsx` file in it. Vitest's built-in `jsdom`
 * environment imports jsdom from the root `node_modules`, but npm installs jsdom only under `frontend/node_modules`, so
 * this environment imports it from here instead.
 */
const jsdomEnvironment: Environment = {
    name: 'jsdom',
    viteEnvironment: 'client',
    setup(global: Record<string, unknown>) {
        const dom = new JSDOM('<!DOCTYPE html>', { pretendToBeVisual: true, url: 'http://localhost:3000' });
        const { keys, originals } = populateGlobal(global, dom.window, { bindFunctions: true });

        return {
            teardown(teardownGlobal: Record<string | symbol, unknown>) {
                for (const key of keys) delete teardownGlobal[key];
                for (const [key, value] of originals) teardownGlobal[key] = value;
                dom.window.close();
            },
        };
    },
};

export default jsdomEnvironment;
