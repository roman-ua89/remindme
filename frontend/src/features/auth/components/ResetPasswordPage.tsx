import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearch } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useResetPassword } from '@/features/auth/queries/use-reset-password';
import { resetPasswordFormSchema } from '@/features/auth/schemas';
import type { ResetPasswordFormValues } from '@/features/auth/schemas';

export const ResetPasswordPage = () => {
    const { token } = useSearch({ from: '/auth/reset-password' });
    const { mutate: submitReset, isPending } = useResetPassword();

    const form = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(resetPasswordFormSchema),
        defaultValues: {
            password: '',
            confirmPassword: '',
        },
    });

    const { control, handleSubmit } = form;

    const onSubmit = (values: ResetPasswordFormValues) => {
        submitReset({ token, password: values.password });
    };

    if (!token) {
        return (
            <div className='grid gap-6'>
                <div className='grid gap-2'>
                    <h1 className='font-heading text-2xl font-semibold tracking-tight'>Reset password</h1>
                    <p className='text-sm text-destructive'>This reset link is missing its token.</p>
                </div>

                <Link to='/' search={{ auth: 'forgot' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                    Request a new reset link
                </Link>
            </div>
        );
    }

    return (
        <div className='grid gap-6'>
            <div className='grid gap-2'>
                <h1 className='font-heading text-2xl font-semibold tracking-tight'>Reset password</h1>
                <p className='text-sm text-muted-foreground'>Choose a new password for your account.</p>
            </div>

            <form className='grid gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
                <Controller
                    control={control}
                    name='password'
                    render={({ field, fieldState }) => (
                        <div className='grid gap-2'>
                            <Label htmlFor='password'>New password</Label>
                            <Input id='password' type='password' autoComplete='new-password' aria-invalid={fieldState.invalid} {...field} />
                            <FieldError message={fieldState.error?.message} />
                        </div>
                    )}
                />

                <Controller
                    control={control}
                    name='confirmPassword'
                    render={({ field, fieldState }) => (
                        <div className='grid gap-2'>
                            <Label htmlFor='confirmPassword'>Confirm new password</Label>
                            <Input id='confirmPassword' type='password' autoComplete='new-password' aria-invalid={fieldState.invalid} {...field} />
                            <FieldError message={fieldState.error?.message} />
                        </div>
                    )}
                />

                <Button type='submit' variant='positive' size='lg' className='mt-1 w-full' disabled={isPending}>
                    {isPending ? 'Saving…' : 'Reset password'}
                </Button>
            </form>
        </div>
    );
};
