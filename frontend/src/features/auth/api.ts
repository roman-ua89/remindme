import type {
    AuthMessage,
    ForgotPasswordInput,
    LoginInput,
    RegisterInput,
    ResendVerificationInput,
    ResetPasswordInput,
    User,
    VerifyEmailInput,
} from '@remindme/contracts/auth';

import { apiClient } from '@/lib/api-client';
import { isUnauthorizedError } from '@/lib/auth';

export async function login(input: LoginInput): Promise<User> {
    const { data } = await apiClient.post<User>('/auth/login', input);
    return data;
}

/** Creates the account and emails the verification link. No session: the user signs in with their password once the link is opened. */
export async function register(input: RegisterInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/register', input);
    return data;
}

export async function logout(): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/logout');
    return data;
}

/** Ends every session of the user, on all devices, this one included. */
export async function logoutEverywhere(): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/logout-all');
    return data;
}

/** `null` means guest: `/auth/me` answers 401 without a session. Cached as `null` so guests don't refetch on every navigation. */
export async function getCurrentUser(): Promise<User | null> {
    try {
        const { data } = await apiClient.get<User>('/auth/me');
        return data;
    } catch (error) {
        if (isUnauthorizedError(error)) return null;
        throw error;
    }
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/forgot-password', input);
    return data;
}

export async function resetPassword(input: ResetPasswordInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/reset-password', input);
    return data;
}

/** Verifies the email only. No session cookie: the user signs in with their password next. */
export async function verifyEmail(input: VerifyEmailInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/verify-email', input);
    return data;
}

/** Answers the same for every email; a link is sent only to an account still waiting for verification. */
export async function resendVerification(input: ResendVerificationInput): Promise<AuthMessage> {
    const { data } = await apiClient.post<AuthMessage>('/auth/resend-verification', input);
    return data;
}
