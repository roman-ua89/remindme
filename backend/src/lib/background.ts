import { waitUntil } from '@vercel/functions';

/**
 * Starts `task` without making the response wait for it. On Vercel, `waitUntil` keeps the function alive until the
 * task settles; an unawaited promise alone could be frozen with the instance once the response is sent. Outside
 * Vercel `waitUntil` does nothing and the long-running server simply finishes the task.
 * Failures are logged, never thrown: by then the caller has already answered.
 */
export function runInBackground(label: string, task: () => Promise<void>): void {
    const promise = task().catch((error: unknown) => {
        console.error(`${label} failed`, error);
    });
    waitUntil(promise);
}
