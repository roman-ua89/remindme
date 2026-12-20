import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useResendVerification } from '@/features/auth/queries/use-resend-verification';
import { resendVerificationFormSchema } from '@/features/auth/schemas';
import type { ResendVerificationFormValues } from '@/features/auth/schemas';

/**
 * Shown after registration, and from an expired verification link. The account can't sign in until its email link
 * is opened, so the only action here is sending a new link. The email comes prefilled after registration.
 */
export const CheckEmailView = () => {
    const { t } = useTranslation();
    const registeredEmail = useLocation({ select: (location) => location.state.registeredEmail });
    const { mutate: resend, isPending } = useResendVerification();

    const form = useForm<ResendVerificationFormValues>({
        resolver: zodResolver(resendVerificationFormSchema),
        defaultValues: {
            email: registeredEmail ?? '',
        },
    });

    const { control, handleSubmit } = form;

    const onSubmit = (values: ResendVerificationFormValues) => {
        resend(values);
    };

    return (
        <form className='grid gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
            <p className='text-sm text-muted-foreground'>{t('auth.checkEmail.hint')}</p>

            <Controller
                control={control}
                name='email'
                render={({ field, fieldState }) => (
                    <div className='grid gap-2'>
                        <Label htmlFor='email'>{t('auth.fields.email')}</Label>
                        <Input id='email' type='email' autoComplete='email' aria-invalid={fieldState.invalid} {...field} />
                        <FieldError message={fieldState.error?.message} />
                    </div>
                )}
            />

            <Button type='submit' variant='outline' size='lg' className='mt-1 w-full' disabled={isPending}>
                {isPending ? t('auth.checkEmail.submitting') : t('auth.checkEmail.submit')}
            </Button>

            <p className='text-center text-sm text-muted-foreground'>
                {t('auth.checkEmail.alreadyVerified')}{' '}
                <Link to='/' search={{ auth: 'login' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                    {t('auth.checkEmail.signIn')}
                </Link>
            </p>
        </form>
    );
};
