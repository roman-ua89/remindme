import { zodResolver } from '@hookform/resolvers/zod';
import type { User } from '@remindme/contracts/auth';
import { Check } from 'lucide-react';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { FieldError } from '@/components/shared/FieldError';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PasswordStrengthMeter } from '@/features/account/components/PasswordStrengthMeter';
import { useChangePassword } from '@/features/account/queries/use-change-password';
import { changePasswordFormSchema } from '@/features/account/schemas';
import type { ChangePasswordFormValues } from '@/features/account/schemas';
import { useForgotPassword } from '@/features/auth/queries/use-forgot-password';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';

type PasswordSecurityCardProps = {
    user: User;
};

/** The id the settings nav links to. */
export const PASSWORD_SECURITY_SECTION_ID = 'password-security';

const EMPTY_VALUES: ChangePasswordFormValues = { currentPassword: '', newPassword: '', confirmPassword: '' };

export const PasswordSecurityCard = ({ user }: PasswordSecurityCardProps) => {
    const { t } = useTranslation();
    const { mutate: changePassword, isPending } = useChangePassword();
    const { mutate: sendResetLink, isPending: isSendingResetLink } = useForgotPassword();

    const {
        control,
        handleSubmit,
        reset,
        setError,
        trigger,
        watch,
        formState: { isValid },
    } = useForm<ChangePasswordFormValues>({
        resolver: zodResolver(changePasswordFormSchema),
        mode: 'onChange',
        defaultValues: EMPTY_VALUES,
    });

    const newPassword = useWatch({ control, name: 'newPassword' });

    // The two rules that compare fields show their error on one field, and react-hook-form only re-checks the field being typed in.
    // So typing in New re-checks Confirm, and typing in Current re-checks New, to keep those errors in step.
    useEffect(() => {
        const subscription = watch((values, { name }) => {
            if (name === 'newPassword' && values.confirmPassword) void trigger('confirmPassword');
            if (name === 'currentPassword' && values.newPassword) void trigger('newPassword');
        });
        return () => subscription.unsubscribe();
    }, [watch, trigger]);

    // Field errors from the API (a wrong current password, or a new one equal to it) appear under their field, not as a toast.
    const showFieldErrors = (error: unknown) => {
        if (!(error instanceof ApiClientError) || !error.fieldErrors) return;

        for (const fieldError of error.fieldErrors) {
            const { field } = fieldError;
            if (field === 'currentPassword' || field === 'newPassword') setError(field, { message: translateApiMessage(fieldError) });
        }
    };

    const onSubmit = (values: ChangePasswordFormValues) => {
        // The confirmation is only for the form, so the API gets the two passwords alone.
        changePassword(
            { currentPassword: values.currentPassword, newPassword: values.newPassword },
            {
                onSuccess: () => {
                    reset(EMPTY_VALUES);
                },
                onError: showFieldErrors,
            },
        );
    };

    const handleForgotPassword = () => {
        sendResetLink(
            { email: user.email },
            {
                onSuccess: () => {
                    toast.success(t('account.password.resetSent', { email: user.email }), {
                        description: t('account.password.resetSentDescription'),
                    });
                },
            },
        );
    };

    return (
        <Card
            id={PASSWORD_SECURITY_SECTION_ID}
            aria-labelledby='password-security-title'
            className='scroll-mt-6 gap-4.5 rounded-2xl p-6 px-6.5 hover:ring-foreground/10'
        >
            <div className='flex flex-col gap-1'>
                <h2 id='password-security-title' className='font-heading text-2xl font-medium tracking-tight'>
                    {t('account.password.title')}
                </h2>
                <p className='text-sm text-muted-foreground'>{t('account.password.description')}</p>
            </div>

            <form className='flex flex-col gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
                {/* Lets password managers pair the new password with this account. It is never shown or focused. */}
                <input
                    type='email'
                    name='username'
                    autoComplete='username'
                    value={user.email}
                    readOnly
                    tabIndex={-1}
                    aria-hidden='true'
                    className='sr-only'
                />

                <Controller
                    control={control}
                    name='currentPassword'
                    render={({ field, fieldState }) => (
                        <div className='grid max-w-[380px] content-start gap-2'>
                            <Label htmlFor='changePasswordCurrent'>{t('auth.fields.currentPassword')}</Label>
                            <PasswordInput id='changePasswordCurrent' autoComplete='current-password' aria-invalid={fieldState.invalid} {...field} />
                            <FieldError message={fieldState.error?.message} />
                            <button
                                type='button'
                                onClick={handleForgotPassword}
                                disabled={isSendingResetLink}
                                className='justify-self-start rounded-sm text-[13px] text-primary-hover underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50'
                            >
                                {t('account.password.forgot')}
                            </button>
                        </div>
                    )}
                />

                <div className='grid gap-4 md:grid-cols-2'>
                    <Controller
                        control={control}
                        name='newPassword'
                        render={({ field, fieldState }) => (
                            <div className='grid content-start gap-2'>
                                <Label htmlFor='changePasswordNew'>{t('auth.fields.newPassword')}</Label>
                                <PasswordInput id='changePasswordNew' autoComplete='new-password' aria-invalid={fieldState.invalid} {...field} />
                                <PasswordStrengthMeter password={field.value} error={fieldState.error?.message} />
                            </div>
                        )}
                    />

                    <Controller
                        control={control}
                        name='confirmPassword'
                        render={({ field, fieldState }) => {
                            const isMatching = field.value !== '' && field.value === newPassword && !fieldState.error;

                            return (
                                <div className='grid content-start gap-2'>
                                    <Label htmlFor='changePasswordConfirm'>{t('auth.fields.confirmNewPassword')}</Label>
                                    <PasswordInput
                                        id='changePasswordConfirm'
                                        autoComplete='new-password'
                                        aria-invalid={fieldState.invalid}
                                        {...field}
                                    />
                                    {isMatching ? (
                                        <p className='flex items-center gap-1.5 text-[13px] text-positive'>
                                            <Check aria-hidden='true' className='size-3.5' />
                                            {t('account.password.matching')}
                                        </p>
                                    ) : (
                                        <FieldError message={fieldState.error?.message} />
                                    )}
                                </div>
                            );
                        }}
                    />
                </div>

                <div className='flex justify-end'>
                    <Button type='submit' variant='positive' disabled={isPending || !isValid}>
                        {t('account.password.submit')}
                    </Button>
                </div>
            </form>
        </Card>
    );
};
