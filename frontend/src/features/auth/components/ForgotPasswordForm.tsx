import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { Controller, useForm } from 'react-hook-form';

import { FieldError } from '@/components/shared/FieldError';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useForgotPassword } from '@/features/auth/queries/use-forgot-password';
import { forgotPasswordFormSchema } from '@/features/auth/schemas';
import type { ForgotPasswordFormValues } from '@/features/auth/schemas';

export const ForgotPasswordForm = () => {
    const { mutate: requestReset, data, isPending } = useForgotPassword();

    const form = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordFormSchema),
        defaultValues: {
            email: '',
        },
    });

    const { control, handleSubmit } = form;

    const onSubmit = (values: ForgotPasswordFormValues) => {
        requestReset(values);
    };

    return (
        <form className='grid gap-4' noValidate onSubmit={handleSubmit(onSubmit)}>
            <Controller
                control={control}
                name='email'
                render={({ field, fieldState }) => (
                    <div className='grid gap-2'>
                        <Label htmlFor='email'>Email</Label>
                        <Input id='email' type='email' autoComplete='email' aria-invalid={fieldState.invalid} {...field} />
                        <FieldError message={fieldState.error?.message} />
                    </div>
                )}
            />

            <Button type='submit' variant='positive' size='lg' className='mt-1 w-full' disabled={isPending}>
                {isPending ? 'Sending…' : 'Send reset link'}
            </Button>

            {data ? (
                <p role='status' className='text-sm text-muted-foreground'>
                    {data.message}
                </p>
            ) : null}

            <p className='text-center text-sm text-muted-foreground'>
                <Link to='/' search={{ auth: 'login' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                    Back to sign in
                </Link>
            </p>
        </form>
    );
};
