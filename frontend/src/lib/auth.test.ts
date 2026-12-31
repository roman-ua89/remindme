import { toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@/lib/api-client';
import { getAuthRedirect, getSafeRedirect, toastApiError } from '@/lib/auth';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));

afterEach(() => {
    vi.clearAllMocks();
});

describe('getAuthRedirect', () => {
    it('redirects a logged-in user away from /auth/login', () => {
        expect(getAuthRedirect({ isAuthenticated: true, pathname: '/auth/login' })).toEqual({ openLogin: false });
    });

    it('lets a logged-in user open /auth/verify-email', () => {
        expect(getAuthRedirect({ isAuthenticated: true, pathname: '/auth/verify-email' })).toBeNull();
    });

    it('lets a logged-in user open /auth/reset-password', () => {
        expect(getAuthRedirect({ isAuthenticated: true, pathname: '/auth/reset-password' })).toBeNull();
    });

    it('lets a logged-in user open /auth/confirm-email-change', () => {
        expect(getAuthRedirect({ isAuthenticated: true, pathname: '/auth/confirm-email-change' })).toBeNull();
    });

    it('sends a guest from /categories home with the login dialog open', () => {
        expect(getAuthRedirect({ isAuthenticated: false, pathname: '/categories' })).toEqual({ openLogin: true });
    });

    it('lets a guest open /auth/login', () => {
        expect(getAuthRedirect({ isAuthenticated: false, pathname: '/auth/login' })).toBeNull();
    });

    it('lets a guest open /about', () => {
        expect(getAuthRedirect({ isAuthenticated: false, pathname: '/about' })).toBeNull();
    });

    it('lets a guest open /how-it-works', () => {
        expect(getAuthRedirect({ isAuthenticated: false, pathname: '/how-it-works' })).toBeNull();
    });
});

describe('getSafeRedirect', () => {
    it.each(['/player', '/categories/1/topics/2?page=3#top', '/'])('keeps the path %s', (redirect) => {
        expect(getSafeRedirect(redirect)).toBe(redirect);
    });

    it.each([
        ['missing', undefined],
        ['empty', ''],
        ['a full URL', 'https://evil.example/player'],
        ['protocol-relative', '//evil.example/player'],
        ['a backslash host', '/\\evil.example'],
        ['a tab a browser drops', '/\t/evil.example'],
        ['a relative path', 'player'],
        ['a javascript: URL', 'javascript:alert(1)'],
    ])('drops %s', (_case, redirect) => {
        expect(getSafeRedirect(redirect)).toBeUndefined();
    });
});

describe('toastApiError', () => {
    it('shows the request’s error message', () => {
        toastApiError(new ApiClientError('Category name is taken', 409));

        expect(toast.error).toHaveBeenCalledWith('Category name is taken');
    });

    it('uses the fallback when the error has no message', () => {
        toastApiError(new ApiClientError('', 500), 'Fallback message');

        expect(toast.error).toHaveBeenCalledWith('Fallback message');
    });

    it('stays silent for a request that failed because the session ended, which has its own message', () => {
        const error = new ApiClientError('Invalid or expired session', 401);
        error.sessionEnded = true;

        toastApiError(error);

        expect(toast.error).not.toHaveBeenCalled();
    });
});
