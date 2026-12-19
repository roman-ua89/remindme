import type {
    AuthMessage,
    ChangePasswordInput,
    ConfirmEmailChangeInput,
    DeleteAccountInput,
    RequestEmailChangeInput,
    UpdateUserSettingsInput,
    User,
} from '@remindme/contracts/auth';

import type { ProfileFormValues } from '@/features/account/schemas';
import { apiClient } from '@/lib/api-client';

/** Saves the display name. An empty name is sent as an empty string and stored as null. */
export async function updateProfile(input: ProfileFormValues): Promise<User> {
    const { data } = await apiClient.patch<User>('/auth/me', input);
    return data;
}

/** Saves any subset of the account settings (today: `language`). Answers the user with the new settings. */
export async function updateUserSettings(input: UpdateUserSettingsInput): Promise<User> {
    const { data } = await apiClient.patch<User>('/auth/me/settings', input);
    return data;
}

/** Checks the password and emails a confirmation link to the new address. The email changes only once that link is opened. */
export async function requestEmailChange(input: RequestEmailChangeInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/me/email-change', input);
    return data;
}

/** Sends a new link to the pending address and invalidates the old one. */
export async function resendEmailChange(): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/me/email-change/resend');
    return data;
}

/** Drops the pending request: its link stops working. */
export async function cancelEmailChange(): Promise<AuthMessage> {
    const { data } = await apiClient.delete<AuthMessage>('/auth/me/email-change');
    return data;
}

/** Public: called from the link in the email. Signs out every other session of the user. */
export async function confirmEmailChange(input: ConfirmEmailChangeInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/confirm-email-change', input);
    return data;
}

/** Deletes the account with its whole library after checking the password and the typed email. The API clears the session cookie. */
export async function deleteAccount(input: DeleteAccountInput): Promise<AuthMessage> {
    const { data } = await apiClient.delete<AuthMessage>('/auth/me', { data: input });
    return data;
}

/** Checks the current password and sets the new one. The API re-issues this browser's cookie and ends every other session. */
export async function changePassword(input: ChangePasswordInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/me/password', input);
    return data;
}
