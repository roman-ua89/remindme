import { Mail } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { useCancelEmailChange } from '@/features/account/queries/use-cancel-email-change';
import { useResendEmailChange } from '@/features/account/queries/use-resend-email-change';

type PendingEmailChangeBannerProps = {
    pendingEmail: string;
};

export const PendingEmailChangeBanner = ({ pendingEmail }: PendingEmailChangeBannerProps) => {
    const { t } = useTranslation();
    const { mutate: resend, isPending: isResending } = useResendEmailChange();
    const { mutate: cancel, isPending: isCancelling } = useCancelEmailChange();
    const isBusy = isResending || isCancelling;

    return (
        <div role='status' className='flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-info px-3.5 py-3 text-sm text-info-foreground'>
            <Mail aria-hidden='true' className='size-4 shrink-0' />
            <span className='min-w-0 flex-1 break-all'>
                <Trans i18nKey='account.pendingEmail.text' values={{ email: pendingEmail }} components={{ strong: <strong /> }} />
            </span>
            <div className='flex gap-1'>
                <Button type='button' variant='ghost' size='sm' disabled={isBusy} onClick={() => resend()}>
                    {t('account.pendingEmail.resend')}
                </Button>
                <Button type='button' variant='ghost' size='sm' disabled={isBusy} onClick={() => cancel()}>
                    {t('account.pendingEmail.cancel')}
                </Button>
            </div>
        </div>
    );
};
