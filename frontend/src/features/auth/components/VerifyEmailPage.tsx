import { Link, useSearch } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useVerifyEmail } from '@/features/auth/queries/use-verify-email';
import { getApiErrorMessage } from '@/lib/auth';

export const VerifyEmailPage = () => {
    const { t } = useTranslation();
    const { token } = useSearch({ from: '/auth/verify-email' });
    const { mutate: verify, isSuccess, isError, error } = useVerifyEmail();
    const hasRequested = useRef(false);

    useEffect(() => {
        // Call the API once per mount, even if the effect runs again.
        if (!token || hasRequested.current) return;

        hasRequested.current = true;
        verify({ token });
    }, [token, verify]);

    let message = t('auth.verify.verifying');
    if (!token) {
        message = t('auth.verify.missingToken');
    } else if (isSuccess) {
        message = t('auth.verify.verified');
    } else if (isError) {
        message = getApiErrorMessage(error);
    }

    const isFailure = !token || isError;

    return (
        <div className='grid gap-6'>
            <div className='grid gap-2'>
                <h1 className='font-heading text-2xl font-semibold tracking-tight'>{t('auth.verify.title')}</h1>
                <p role='status' className={isFailure ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                    {message}
                </p>
            </div>

            {isFailure ? (
                <div className='flex flex-wrap gap-x-6 gap-y-2'>
                    <Link to='/' search={{ auth: 'check-email' }} preload={false} className={AUTH_LINK_CLASS_NAME}>
                        {t('auth.verify.getNewLink')}
                    </Link>
                    <Link to='/' search={{ auth: 'login' }} preload={false} className={AUTH_LINK_CLASS_NAME}>
                        {t('auth.verify.signIn')}
                    </Link>
                </div>
            ) : null}
        </div>
    );
};
