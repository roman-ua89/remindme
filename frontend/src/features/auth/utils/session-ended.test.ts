import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { handleSessionEnded } from '@/features/auth/utils/session-ended';
import { queryKeys } from '@/lib/query-keys';

vi.mock('sonner', () => ({ toast: { info: vi.fn() } }));

const USER = { id: 'user-1', email: 'user@example.com', displayName: null, emailVerified: true, roles: ['user'], permissions: [] };

afterEach(() => {
    vi.clearAllMocks();
});

describe('handleSessionEnded', () => {
    it('turns a signed-in tab into a guest, drops per-user caches and opens sign-in', () => {
        const queryClient = new QueryClient();
        queryClient.setQueryData(queryKeys.auth.currentUser, USER);
        queryClient.setQueryData(queryKeys.stats.all, { revised: 5 });
        queryClient.setQueryData(queryKeys.activity.all, []);
        const openSignIn = vi.fn();

        handleSessionEnded(queryClient, openSignIn);

        expect(queryClient.getQueryData(queryKeys.auth.currentUser)).toBeNull();
        expect(queryClient.getQueryData(queryKeys.stats.all)).toBeUndefined();
        expect(queryClient.getQueryData(queryKeys.activity.all)).toBeUndefined();
        expect(openSignIn).toHaveBeenCalledOnce();
    });

    it('acts once for a burst of failing requests', () => {
        const queryClient = new QueryClient();
        queryClient.setQueryData(queryKeys.auth.currentUser, USER);
        const openSignIn = vi.fn();

        handleSessionEnded(queryClient, openSignIn);
        handleSessionEnded(queryClient, openSignIn);

        expect(openSignIn).toHaveBeenCalledOnce();
    });

    it('leaves a guest tab alone', () => {
        const queryClient = new QueryClient();
        queryClient.setQueryData(queryKeys.auth.currentUser, null);
        const openSignIn = vi.fn();

        handleSessionEnded(queryClient, openSignIn);

        expect(openSignIn).not.toHaveBeenCalled();
    });
});
