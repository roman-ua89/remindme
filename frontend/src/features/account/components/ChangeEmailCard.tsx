import { zodResolver } from '@hookform/resolvers/zod';
import type { User } from '@remindme/contracts/auth';
import { Mail } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PendingEmailChangeBanner } from '@/features/account/components/PendingEmailChangeBanner';
import { createEmailChangeFormSchema } from '@/features/account/schemas';
import type { EmailChangeFormValues } from '@/features/account/schemas';
import { useRequestEmailChange } from '@/features/account/queries/use-request-email-change';
import { translateApiMessage } from '@/i18n/translate';
import { ApiClientError } from '@/lib/api-client';

type ChangeEmailCardProps = {
    user: User;
    /** Set when the card was opened with the Change button, so the new email field takes focus. */
    focusNewEmail: boolean;
    onClose: () => void;
};

const EMPTY_VALUES: EmailChangeFormValues = { newEmail: '', currentPassword: '' };

export const ChangeEmailCard = ({ user, focusNewEmail, onClose }: ChangeEmailCardProps) => {
    const { t } = useTranslation();
    const { mutate: requestChange, isPending } = useRequestEmailChange();

    const resolver = useMemo(() => zodResolver(createEmailChangeFormSchema(user.email)), [user.email]);

    const form = useForm<EmailChangeFormValues>({
        resolver,
        mode: 'onChange',
        defaultValues: EMPTY_VALUES,
    });

    const {
        control,
        handleSubmit,
        reset,
        resetField,
        setError,
        setFocus,
        formState: { isValid },
    } = form;

    useEffect(() => {
        if (focusNewEmail) setFocus('newEmail');
    }, [focusNewEmail, setFocus]);

    // Field errors from the API (a wrong password) appear under their field, not as a toast.
    const showFieldErrors = (error: unknown) => {
        if (!(error instanceof ApiClientError) || !error.fieldErrors) return;

        for (const fieldError of error.fieldErrors) {
            const { field } = fieldError;
            if (field === 'currentPassword' || field === 'newEmail') setError(field, { message: translateApiMessage(fieldError) });
        }
    };

    const onSubmit = (values: EmailChangeFormValues) => {
        requestChange(values, {
            // The password is spent; the new address stays so the pending banner still matches the field.
            onSuccess: () => {
                resetField('currentPassword');
            },
            onError: showFieldErrors,
        });
    };

    const handleCancel = () => {
        reset(EMPTY_VALUES);
        onClose();
    };

    return (
        <Card className='gap-4.5 rounded-2xl p-6 px-6.5 ring-info-border hover:ring-info-border'>
            <div className='flex items-start justify-between gap-4'>
                <div className='flex flex-col gap-1'>
                    <h2 className='font-heading text-xl font-medium tracking-tight'>{t('account.email.title')}</h2>
                    <p className='text-sm text-muted-foreground'>{t('account.email.description')}</p>
                </div>
                <span
                    aria-hidden='true'
                    className='flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-block-link-soft text-block-link'
                >
                    <Mail className='size-[17px]' />
                </span>
            </div>

            <form className='flex flex-col gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
                <div className='grid gap-4 md:grid-cols-2'>
                    <Controller
                        control={control}
                        name='newEmail'
                        render={({ field, fieldState }) => (
                            <div className='grid content-start gap-2'>
                                <Label htmlFor='newEmail'>{t('account.email.newEmail')}</Label>
                                <Input id='newEmail' type='email' autoComplete='email' aria-invalid={fieldState.invalid} {...field} />
                                <FieldError message={fieldState.error?.message} />
                            </div>
                        )}
                    />

                    <Controller
                        control={control}
                        name='currentPassword'
                        render={({ field, fieldState }) => (
                            <div className='grid content-start gap-2'>
                                <Label htmlFor='currentPassword'>{t('auth.fields.currentPassword')}</Label>
                                <Input
                                    id='currentPassword'
                                    type='password'
                                    autoComplete='current-password'
                                    aria-invalid={fieldState.invalid}
                                    {...field}
                                />
                                <FieldError message={fieldState.error?.message} />
                            </div>
                        )}
                    />
                </div>

                {user.pendingEmail ? <PendingEmailChangeBanner pendingEmail={user.pendingEmail} /> : null}

                <div className='flex justify-end gap-2.5'>
                    <Button type='button' variant='outline' onClick={handleCancel}>
                        {t('common.cancel')}
                    </Button>
                    <Button type='submit' variant='positive' disabled={isPending || !isValid}>
                        {t('account.email.send')}
                    </Button>
                </div>
            </form>
        </Card>
    );
};
