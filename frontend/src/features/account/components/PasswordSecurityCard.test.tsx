import type { User } from '@remindme/contracts/auth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { PasswordSecurityCard } from '@/features/account/components/PasswordSecurityCard';
import en from '@/i18n/locales/en';
import uk from '@/i18n/locales/uk';
import { ApiClientError } from '@/lib/api-client';

const mocks = vi.hoisted(() => ({
    changePassword: vi.fn(),
    forgotPassword: vi.fn(),
    toastSuccess: vi.fn(),
    toastError: vi.fn(),
}));

vi.mock('@/features/account/api', () => ({ changePassword: mocks.changePassword }));
vi.mock('@/features/auth/api', () => ({ forgotPassword: mocks.forgotPassword }));
vi.mock('sonner', () => ({ toast: { success: mocks.toastSuccess, error: mocks.toastError } }));

const USER: User = {
    id: '6f1c2b8e-0000-4000-8000-000000000001',
    email: 'anna@example.com',
    displayName: null,
    roles: ['user'],
    permissions: [],
    emailVerified: true,
    pendingEmail: null,
    settings: { language: 'uk' },
    createdAt: '2026-10-01T00:00:00.000Z',
};

function renderCard() {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });

    return render(
        <QueryClientProvider client={queryClient}>
            <PasswordSecurityCard user={USER} />
        </QueryClientProvider>,
    );
}

const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const submitButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Update password' });

function type(label: string, value: string) {
    fireEvent.change(field(label), { target: { value } });
}

function fillValidForm() {
    type('Current password', 'old-pass');
    type('New password', 'new-pass1');
    type('Confirm new password', 'new-pass1');
}

afterEach(() => {
    cleanup();
    vi.resetAllMocks();
});

beforeAll(async () => {
    // The assertions below are the English text. Initialised here, not via `@/i18n`, which reads localStorage at import.
    await i18next.use(initReactI18next).init({
        resources: { en: { translation: en }, uk: { translation: uk } },
        lng: 'en',
        fallbackLng: 'en',
        interpolation: { escapeValue: false },
    });
});

describe('PasswordSecurityCard', () => {
    it('enables Update password only once the form is valid', async () => {
        renderCard();
        expect(submitButton().disabled).toBe(true);

        fillValidForm();

        await waitFor(() => expect(submitButton().disabled).toBe(false));
    });

    it('re-checks the confirmation when the new password changes, so a mismatch shows under Confirm', async () => {
        renderCard();
        fillValidForm();
        await waitFor(() => expect(screen.getByText('Passwords match')).toBeTruthy());

        type('New password', 'new-pass2');

        await waitFor(() => expect(screen.getByText('Passwords do not match')).toBeTruthy());
        expect(submitButton().disabled).toBe(true);
    });

    it('sends only the two passwords, then clears the form and shows the API message', async () => {
        mocks.changePassword.mockResolvedValue({
            message: 'Password changed. Other devices were signed out.',
            messageKey: 'auth.password_changed',
        });
        renderCard();
        fillValidForm();
        await waitFor(() => expect(submitButton().disabled).toBe(false));

        fireEvent.click(submitButton());

        await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledWith('Password changed. Other devices were signed out.'));
        expect(mocks.changePassword).toHaveBeenCalledTimes(1);
        expect(mocks.changePassword.mock.calls[0][0]).toEqual({ currentPassword: 'old-pass', newPassword: 'new-pass1' });
        expect(field('Current password').value).toBe('');
        expect(field('New password').value).toBe('');
        expect(field('Confirm new password').value).toBe('');
    });

    it('shows a wrong current password under its field, without a toast, and keeps what was typed', async () => {
        mocks.changePassword.mockRejectedValue(
            new ApiClientError('Validation failed', 422, 'VALIDATION_ERROR', undefined, [
                { field: 'currentPassword', message: 'Current password is incorrect' },
            ]),
        );
        renderCard();
        fillValidForm();
        await waitFor(() => expect(submitButton().disabled).toBe(false));

        fireEvent.click(submitButton());

        await waitFor(() => expect(screen.getByText('Current password is incorrect')).toBeTruthy());
        expect(mocks.toastError).not.toHaveBeenCalled();
        expect(mocks.toastSuccess).not.toHaveBeenCalled();
        expect(field('New password').value).toBe('new-pass1');
        expect(submitButton().disabled).toBe(true);

        // Retyping the current password clears the server error and allows another try.
        type('Current password', 'old-pass2');
        await waitFor(() => expect(screen.queryByText('Current password is incorrect')).toBeNull());
        await waitFor(() => expect(submitButton().disabled).toBe(false));
    });

    it('toasts an error that is not about a field', async () => {
        mocks.changePassword.mockRejectedValue(new ApiClientError('Too many attempts. Try again later.', 429, 'RATE_LIMITED'));
        renderCard();
        fillValidForm();
        await waitFor(() => expect(submitButton().disabled).toBe(false));

        fireEvent.click(submitButton());

        await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith('Too many attempts. Try again later.'));
    });

    it('sends a reset link to the account email and says that using it signs out every device', async () => {
        mocks.forgotPassword.mockResolvedValue({ message: 'If the email exists, a reset link has been sent', messageKey: 'auth.reset_email_sent' });
        renderCard();

        fireEvent.click(screen.getByRole('button', { name: 'Forgot it? Reset by email' }));

        await waitFor(() =>
            expect(mocks.toastSuccess).toHaveBeenCalledWith('We sent a reset link to anna@example.com', {
                description: 'Using the link signs you out on every device, this one included.',
            }),
        );
        expect(mocks.forgotPassword.mock.calls[0][0]).toEqual({ email: 'anna@example.com' });
    });
});
