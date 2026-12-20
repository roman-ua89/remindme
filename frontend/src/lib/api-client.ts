import axios from 'axios';
import type { AxiosError } from 'axios';
import i18next from 'i18next';

import type { ApiError, FieldError } from '@remindme/contracts/common/errors';

export class ApiClientError extends Error {
    /**
     * Set on a 401 from a request outside `/auth`: the session ended, and the session-ended handler already tells the
     * user. `toastApiError` stays silent for it, so one message is shown instead of two.
     */
    sessionEnded = false;

    constructor(
        message: string,
        public readonly statusCode?: number,
        public readonly code?: string,
        public readonly messageKey?: string,
        public readonly fieldErrors?: FieldError[],
    ) {
        super(message);
        this.name = 'ApiClientError';
    }
}

function normalizeError(error: unknown): ApiClientError {
    if (error instanceof ApiClientError) {
        return error;
    }

    if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError<ApiError>;
        const data = axiosError.response?.data;

        if (data?.message) {
            return new ApiClientError(data.message, axiosError.response?.status, data.code, data.messageKey, data.errors);
        }

        return new ApiClientError(axiosError.message || i18next.t('common.requestFailed'), axiosError.response?.status);
    }

    if (error instanceof Error) {
        return new ApiClientError(error.message);
    }

    return new ApiClientError(i18next.t('common.somethingWentWrong'));
}

export const API_BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1';

/** Client IANA timezone, sent as `X-Timezone`. */
export const CLIENT_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export const apiClient = axios.create({
    baseURL: API_BASE_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
        // Lets the API bucket Player Done/Skip into the user's local day (daily activity chart)
        'X-Timezone': CLIENT_TIME_ZONE,
    },
});

let onSessionEnded: (() => void) | undefined;

/**
 * Sets what runs when a request outside `/auth` answers 401: the session ended while the tab was open (it expired, or
 * **Log out everywhere** or a password reset ran on another device). Set once at startup; the request still rejects.
 */
export function setSessionEndedHandler(handler: () => void) {
    onSessionEnded = handler;
}

/**
 * `/auth` answers 401 as part of its normal flow: `/auth/me` for a guest, a wrong password on login. The signed-in
 * requests under `/auth` are the exception: a 401 from them means the session ended, as it does on any page request.
 */
function isAuthRequest(error: unknown): boolean {
    if (!axios.isAxiosError(error)) return false;

    const url = error.config?.url ?? '';
    if (!url.startsWith('/auth/')) return false;

    const isSignedInRequest =
        (error.config?.method === 'patch' && (url === '/auth/me' || url === '/auth/me/settings')) ||
        url.startsWith('/auth/me/email-change') ||
        url === '/auth/me/password';
    return !isSignedInRequest;
}

apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        const normalized = normalizeError(error);
        if (normalized.statusCode === 401 && !isAuthRequest(error)) {
            normalized.sessionEnded = true;
            onSessionEnded?.();
        }
        return Promise.reject(normalized);
    },
);
