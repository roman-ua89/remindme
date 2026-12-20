import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { FieldError } from '@/components/shared/FieldError';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useRegister } from '@/features/auth/queries/use-register';
import { registerFormSchema } from '@/features/auth/schemas';
import type { RegisterFormValues } from '@/features/auth/schemas';
import { getCurrentLanguage } from '@/i18n';

export const RegisterForm = () => {
    const { t } = useTranslation();
    const { mutate: submitRegistration, isPending } = useRegister();

    const form = useForm<RegisterFormValues>({
        resolver: zodResolver(registerFormSchema),
        defaultValues: {
            email: '',
            password: '',
            confirmPassword: '',
        },
    });

    const { control, handleSubmit } = form;

    const onSubmit = (values: RegisterFormValues) => {
        // The account opens in the language the sign-up page is shown in.
        submitRegistration({ email: values.email, password: values.password, language: getCurrentLanguage() });
    };

    return (
        <form className='grid gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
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

            <Controller
                control={control}
                name='password'
                render={({ field, fieldState }) => (
                    <div className='grid gap-2'>
                        <Label htmlFor='password'>{t('auth.fields.password')}</Label>
                        <PasswordInput id='password' autoComplete='new-password' aria-invalid={fieldState.invalid} {...field} />
                        <FieldError message={fieldState.error?.message} />
                    </div>
                )}
            />

            <Controller
                control={control}
                name='confirmPassword'
                render={({ field, fieldState }) => (
                    <div className='grid gap-2'>
                        <Label htmlFor='confirmPassword'>{t('auth.fields.confirmPassword')}</Label>
                        <PasswordInput id='confirmPassword' autoComplete='new-password' aria-invalid={fieldState.invalid} {...field} />
                        <FieldError message={fieldState.error?.message} />
                    </div>
                )}
            />

            <Button type='submit' variant='positive' size='lg' className='mt-1 w-full' disabled={isPending}>
                {isPending ? t('auth.register.submitting') : t('auth.register.submit')}
            </Button>

            <p className='text-center text-sm text-muted-foreground'>
                {t('auth.register.hasAccount')}{' '}
                <Link to='/' search={{ auth: 'login' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                    {t('auth.register.signIn')}
                </Link>
            </p>
        </form>
    );
};
