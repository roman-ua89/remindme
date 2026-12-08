/** The part of jsdom that src/test/jsdom-environment.ts uses; jsdom ships no types and @types/jsdom is not installed. */
declare module 'jsdom' {
    export class JSDOM {
        constructor(html?: string, options?: { pretendToBeVisual?: boolean; url?: string });
        readonly window: Window & typeof globalThis;
    }
}
