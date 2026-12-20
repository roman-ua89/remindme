import { readFileSync } from 'node:fs';

import { defineConfig } from 'vite';
import { devtools } from '@tanstack/devtools-vite';

import { tanstackRouter } from '@tanstack/router-plugin/vite';

import viteReact from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The app version (frontend/package.json) reaches the app as the `__APP_VERSION__` constant, see src/lib/app-version.ts.
const { version: appVersion } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

const config = defineConfig({
    envDir: '.',
    resolve: { tsconfigPaths: true },
    define: { __APP_VERSION__: JSON.stringify(appVersion) },
    plugins: [devtools(), tailwindcss(), tanstackRouter({ target: 'react', autoCodeSplitting: true }), viteReact()],
    server: {
        // Same-origin in dev: the browser calls /api/v1 on the Vite origin and Vite forwards it to the Express API.
        proxy: {
            '/api': { target: 'http://localhost:3000', changeOrigin: true },
        },
    },
});

export default config;
