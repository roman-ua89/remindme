import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useSearch } from '@tanstack/react-router';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { FieldError } from '@/components/shared/FieldError';
import { PasswordInput } from '@/components/shared/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useLogin } from '@/features/auth/queries/use-login';
import { loginFormSchema } from '@/features/auth/schemas';
import type { LoginFormValues } from '@/features/auth/schemas';

export const LoginForm = () => {
    const { redirect } = useSearch({ strict: false });
    const { mutate: login, isPending } = useLogin(redirect);

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginFormSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const { control, handleSubmit } = form;
    // Carried to the check-email view, so a user whose account waits for verification doesn't type it again.
    const email = useWatch({ control, name: 'email' });

    const onSubmit = (values: LoginFormValues) => {
        login(values);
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

            <Controller
                control={control}
                name='password'
                render={({ field, fieldState }) => (
                    <div className='grid gap-2'>
                        <div className='flex items-center justify-between'>
                            <Label htmlFor='password'>Password</Label>
                            <Link to='/' search={{ auth: 'forgot' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                                Forgot password?
                            </Link>
                        </div>
                        <PasswordInput id='password' autoComplete='current-password' aria-invalid={fieldState.invalid} {...field} />
                        <FieldError message={fieldState.error?.message} />
                    </div>
                )}
            />

            <Button type='submit' variant='positive' size='lg' className='mt-1 w-full' disabled={isPending}>
                {isPending ? 'Signing in…' : 'Sign in'}
            </Button>

            <p className='text-center text-sm text-muted-foreground'>
                No account yet?{' '}
                <Link to='/' search={{ auth: 'register' }} replace preload={false} className={AUTH_LINK_CLASS_NAME}>
                    Create account
                </Link>
            </p>

            {/* An unverified account gets the same "Invalid email or password" as a wrong password, so the way to a new link is always shown. */}
            <p className='-mt-2 text-center text-sm text-muted-foreground'>
                Didn&apos;t get the verification email?{' '}
                <Link
                    to='/'
                    search={{ auth: 'check-email' }}
                    state={{ registeredEmail: email.trim() || undefined }}
                    replace
                    preload={false}
                    className={AUTH_LINK_CLASS_NAME}
                >
                    Send a new link
                </Link>
            </p>
        </form>
    );
};
