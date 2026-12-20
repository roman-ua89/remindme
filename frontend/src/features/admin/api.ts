import type { AdminOverviewResponse } from '@remindme/contracts/admin';
import type {
    AdminFeedback,
    AdminFeedbackListQuery,
    AdminFeedbackListResponse,
    ReplyToFeedbackInput,
    SetFeedbackReadInput,
} from '@remindme/contracts/feedback';

import { apiClient } from '@/lib/api-client';

/** Admin Overview numbers. Needs `users:manage`; "today" is the caller's local day from `X-Timezone`. */
export async function getAdminOverview(): Promise<AdminOverviewResponse> {
    const { data } = await apiClient.get<AdminOverviewResponse>('/admin/overview');
    return data;
}

/** One page of messages, newest first. Needs `users:manage`. */
export async function getAdminFeedbackList(query: AdminFeedbackListQuery): Promise<AdminFeedbackListResponse> {
    const { data } = await apiClient.get<AdminFeedbackListResponse>('/admin/feedback', { params: query });
    return data;
}

/** The unread count for the nav badge: a one-row list request, since `counts` covers the whole inbox. */
export async function getAdminFeedbackUnreadCount(): Promise<number> {
    const { data } = await apiClient.get<AdminFeedbackListResponse>('/admin/feedback', { params: { page: 1, pageSize: 1 } });
    return data.counts.unread;
}

/** Opens a message. The server marks it read as a side effect. */
export async function getAdminFeedback(id: string): Promise<AdminFeedback> {
    const { data } = await apiClient.get<AdminFeedback>(`/admin/feedback/${id}`);
    return data;
}

/** Marks a message read (`read: true`) or unread again (`read: false`). */
export async function setAdminFeedbackRead(id: string, input: SetFeedbackReadInput): Promise<AdminFeedback> {
    const { data } = await apiClient.patch<AdminFeedback>(`/admin/feedback/${id}/read`, input);
    return data;
}

/** Emails the sender the reply and stores it on the message. A message is answered once (409 after that). */
export async function replyToAdminFeedback(id: string, input: ReplyToFeedbackInput): Promise<AdminFeedback> {
    const { data } = await apiClient.post<AdminFeedback>(`/admin/feedback/${id}/reply`, input);
    return data;
}
