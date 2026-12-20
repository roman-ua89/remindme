import { Link, useSearch } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { AUTH_LINK_CLASS_NAME } from '@/features/auth/constants';
import { useConfirmEmailChange } from '@/features/account/queries/use-confirm-email-change';
import { getApiErrorMessage } from '@/lib/auth';

export const ConfirmEmailChangePage = () => {
    const { t } = useTranslation();
    const { token } = useSearch({ from: '/auth/confirm-email-change' });
    const { mutate: confirm, isSuccess, isError, error } = useConfirmEmailChange();
    const hasRequested = useRef(false);

    useEffect(() => {
        // Call the API once per mount, even if the effect runs again.
        if (!token || hasRequested.current) return;

        hasRequested.current = true;
        confirm({ token });
    }, [token, confirm]);

    let message = t('account.confirmPage.confirming');
    if (!token) {
        message = t('account.confirmPage.missingToken');
    } else if (isSuccess) {
        message = t('account.confirmPage.changed');
    } else if (isError) {
        message = getApiErrorMessage(error);
    }

    const isFailure = !token || isError;

    return (
        <div className='grid gap-6'>
            <div className='grid gap-2'>
                <h1 className='font-heading text-2xl font-semibold tracking-tight'>{t('account.confirmPage.title')}</h1>
                <p role='status' className={isFailure ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
                    {message}
                </p>
            </div>

            {isFailure ? (
                <Link to='/account' preload={false} className={AUTH_LINK_CLASS_NAME}>
                    {t('account.confirmPage.goToSettings')}
                </Link>
            ) : null}
        </div>
    );
};
