import type { CreateFeedbackInput, CreateFeedbackResponse } from '@remindme/contracts/feedback';

import { apiClient } from '@/lib/api-client';

/** Sends a message. Public: a guest sends with an email, a signed-in user's account email is used by the API. */
export async function sendFeedback(input: CreateFeedbackInput): Promise<CreateFeedbackResponse> {
    const { data } = await apiClient.post<CreateFeedbackResponse>('/feedback', input);
    return data;
}
