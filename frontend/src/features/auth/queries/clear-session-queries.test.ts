import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';

import { clearSessionQueries } from '@/features/auth/queries/clear-session-queries';
import { queryKeys } from '@/lib/query-keys';

describe('clearSessionQueries', () => {
    it('turns the tab into a guest and drops every cached query of the old account', () => {
        const queryClient = new QueryClient();
        queryClient.setQueryData(queryKeys.auth.currentUser, { id: 'user-1' });
        queryClient.setQueryData(queryKeys.categories.list({ page: 1, pageSize: 20 }), { items: [] });
        queryClient.setQueryData(queryKeys.entities.detail('c1', 't1', 'e1'), { id: 'e1' });
        queryClient.setQueryData(queryKeys.stats.library, { categoriesCount: 1 });
        queryClient.setQueryData(queryKeys.activity.today, { revisedCount: 1 });
        queryClient.setQueryData(queryKeys.player.batch('all'), []);

        clearSessionQueries(queryClient);

        expect(queryClient.getQueryData(queryKeys.auth.currentUser)).toBeNull();
        const remainingKeys = queryClient
            .getQueryCache()
            .getAll()
            .map((query) => query.queryKey);
        expect(remainingKeys).toEqual([queryKeys.auth.currentUser]);
    });
});
