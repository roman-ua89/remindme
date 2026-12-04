import { afterEach, describe, expect, it, vi } from 'vitest';

import { runInBackground } from './background.js';

const { waitUntil } = vi.hoisted(() => ({ waitUntil: vi.fn() }));
vi.mock('@vercel/functions', () => ({ waitUntil }));

afterEach(() => {
    vi.restoreAllMocks();
    waitUntil.mockReset();
});

describe('runInBackground', () => {
    it('starts the task at once and hands it to waitUntil', async () => {
        const task = vi.fn(() => Promise.resolve());

        runInBackground('Test task', task);

        expect(task).toHaveBeenCalledOnce();
        expect(waitUntil).toHaveBeenCalledOnce();
        await expect(waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
    });

    it('logs a failed task instead of rejecting', async () => {
        const error = new Error('mail driver down');
        const log = vi.spyOn(console, 'error').mockImplementation(() => {});

        runInBackground('Test task', () => Promise.reject(error));

        await expect(waitUntil.mock.calls[0][0]).resolves.toBeUndefined();
        expect(log).toHaveBeenCalledWith('Test task failed', error);
    });
});
