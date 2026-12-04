import { Link, useSearch } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';

import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useVerifyEmail } from '@/features/auth/queries/use-verify-email';
import { getApiErrorMessage } from '@/lib/auth';

export const VerifyEmailPage = () => {
    const { token } = useSearch({ from: '/auth/verify-email' });
    const { mutate: verify, isSuccess, isError, error } = useVerifyEmail();
    const hasRequested = useRef(false);

    useEffect(() => {
        // Call the API once per mount, even if the effect runs again.
        if (!token || hasRequested.current) return;

        hasRequested.current = true;
        verify({ token });
    }, [token, verify]);

    let message = 'Verifying your email…';
    if (!token) {
        message = 'This verification link is missing its token.';
    } else if (isSuccess) {
        message = 'Email verified. Opening sign-in…';
    } else if (isError) {
        message = getApiErrorMessage(error);
    }

    const isFailure = !token || isError;

    return (
        <div className='grid gap-6'>
            <div className='grid gap-2'>
                <h1 className='font-heading text-2xl font-semibold tracking-tight'>Verify email</h1>
                <p role='status' className={isFailure ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                    {message}
                </p>
            </div>

            {isFailure ? (
                <div className='flex flex-wrap gap-x-6 gap-y-2'>
                    <Link to='/' search={{ auth: 'check-email' }} preload={false} className={AUTH_LINK_CLASS_NAME}>
                        Get a new link
                    </Link>
                    <Link to='/' search={{ auth: 'login' }} preload={false} className={AUTH_LINK_CLASS_NAME}>
                        Sign in
                    </Link>
                </div>
            ) : null}
        </div>
    );
};
