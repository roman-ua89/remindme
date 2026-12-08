import type { AdminOverviewResponse } from '@remindme/contracts/admin';

import { apiClient } from '@/lib/api-client';

/** Admin Overview numbers. Needs `users:manage`; "today" is the caller's local day from `X-Timezone`. */
export async function getAdminOverview(): Promise<AdminOverviewResponse> {
    const { data } = await apiClient.get<AdminOverviewResponse>('/admin/overview');
    return data;
}
