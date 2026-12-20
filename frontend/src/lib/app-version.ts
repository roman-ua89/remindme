/** Set at build time by Vite `define` from frontend/package.json (vite.config.ts). Bumping the version stays a manual edit. */
declare const __APP_VERSION__: string;

export const APP_VERSION: string = __APP_VERSION__;
