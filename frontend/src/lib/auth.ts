import i18next from 'i18next';
import { toast } from 'sonner';

import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';

export function getApiErrorMessage(error: unknown, fallback = i18next.t('common.somethingWentWrong')) {
    if (error instanceof ApiClientError) {
        return translateApiMessage(error) || fallback;
    }

    if (error instanceof Error) {
        return error.message || fallback;
    }

    return fallback;
}

/**
 * Shows a failed request's message as an error toast. Silent for a request that failed because the session ended:
 * the session-ended handler already says "Your session has ended" and opens sign-in.
 */
export function toastApiError(error: unknown, fallback?: string) {
    if (error instanceof ApiClientError && error.sessionEnded) return;
    toast.error(getApiErrorMessage(error, fallback));
}

export function isUnauthorizedError(error: unknown) {
    return error instanceof ApiClientError && error.statusCode === 401;
}

/**
 * The page to open after sign-in (the `redirect` search param), or `undefined` when it is missing or might lead off
 * this site. Only a path is accepted: one leading `/`, and no `//`, backslash or whitespace that a browser could read
 * as another host (`//evil.example`, `/\evil.example`, `https://…`).
 */
export function getSafeRedirect(redirect: string | undefined): string | undefined {
    if (!redirect || !redirect.startsWith('/') || redirect.startsWith('//') || /[\\\s]/.test(redirect)) return undefined;
    return redirect;
}

/** Pages open to everyone, signed in or not; email links land on the `/auth/*` ones. */
const PUBLIC_PATHNAMES = ['/', '/feedback', '/about', '/how-it-works', '/auth/verify-email', '/auth/reset-password', '/auth/confirm-email-change'];

/**
 * Where the root guard should send the visitor, or `null` to let them through.
 * Every redirect goes to the public home page; `openLogin` opens the login dialog there.
 */
export function getAuthRedirect(options: { isAuthenticated: boolean; pathname: string }): { openLogin: boolean } | null {
    const isAuthRoute = options.pathname === '/auth' || options.pathname.startsWith('/auth/');
    const isPublicRoute = PUBLIC_PATHNAMES.includes(options.pathname);

    if (options.isAuthenticated && isAuthRoute && !isPublicRoute) return { openLogin: false };
    if (!options.isAuthenticated && !isAuthRoute && !isPublicRoute) return { openLogin: true };
    return null;
}
