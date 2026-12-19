import { AxiosError } from 'axios';
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError, apiClient, setSessionEndedHandler } from '@/lib/api-client';

/** Answers every request with `status`, without a network. */
const answerWith =
    (status: number): AxiosAdapter =>
    (config: InternalAxiosRequestConfig) =>
        Promise.reject(
            new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, {
                status,
                statusText: '',
                headers: {},
                config,
                data: { statusCode: status, code: 'UNAUTHORIZED', message: 'Invalid or expired session' },
            }),
        );

afterEach(() => {
    setSessionEndedHandler(() => {});
});

describe('apiClient 401 handling', () => {
    it('reports an ended session on a 401 from a page request, and still rejects it', async () => {
        const onSessionEnded = vi.fn();
        setSessionEndedHandler(onSessionEnded);

        await expect(apiClient.get('/stats', { adapter: answerWith(401) })).rejects.toBeInstanceOf(ApiClientError);
        expect(onSessionEnded).toHaveBeenCalledOnce();
    });

    it('flags that error as session-ended, so the request’s own toast can stay silent', async () => {
        await expect(apiClient.get('/stats', { adapter: answerWith(401) })).rejects.toMatchObject({ sessionEnded: true });
    });

    it.each(['/auth/me', '/auth/login'])('ignores a 401 from %s, which answers 401 as part of its normal flow', async (url) => {
        const onSessionEnded = vi.fn();
        setSessionEndedHandler(onSessionEnded);

        await expect(apiClient.get(url, { adapter: answerWith(401) })).rejects.toMatchObject({ statusCode: 401, sessionEnded: false });
        expect(onSessionEnded).not.toHaveBeenCalled();
    });

    it.each([
        ['PATCH', '/auth/me'],
        ['PATCH', '/auth/me/settings'],
        ['POST', '/auth/me/email-change'],
        ['POST', '/auth/me/email-change/resend'],
        ['DELETE', '/auth/me/email-change'],
        ['POST', '/auth/me/password'],
    ])('reports a 401 from the signed-in %s %s, because the session ended', async (method, url) => {
        const onSessionEnded = vi.fn();
        setSessionEndedHandler(onSessionEnded);

        await expect(apiClient.request({ method, url, adapter: answerWith(401) })).rejects.toMatchObject({
            statusCode: 401,
            sessionEnded: true,
        });
        expect(onSessionEnded).toHaveBeenCalledOnce();
    });

    it('ignores other errors', async () => {
        const onSessionEnded = vi.fn();
        setSessionEndedHandler(onSessionEnded);

        await expect(apiClient.get('/stats', { adapter: answerWith(403) })).rejects.toMatchObject({ statusCode: 403 });
        expect(onSessionEnded).not.toHaveBeenCalled();
    });
});
