import { Link, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { FoundBugButton } from '@/components/layout/FoundBugButton';
import { PageContainer } from '@/components/layout/PageContainer';
import { useFeedbackFrom } from '@/components/layout/use-feedback-from';
import { APP_VERSION } from '@/lib/app-version';

/** Shared footer, rendered once in `routes/__root.tsx`: it scrolls with the page and is not fixed. */
export const AppFooter = () => {
    const { t } = useTranslation();
    const from = useFeedbackFrom();
    const isFeedbackPage = useRouterState({ select: (state) => state.location.pathname === '/feedback' });

    return (
        <footer className='pt-4 pb-8'>
            <PageContainer className='grid grid-cols-[1fr_auto_1fr] items-center'>
                <p className='col-start-2 text-[13px] text-muted-foreground'>
                    {t('common.footer.version', { version: APP_VERSION })}
                    <span aria-hidden='true' className='mx-1.5'>
                        {t('common.footer.separator')}
                    </span>
                    {isFeedbackPage ? (
                        <span aria-current='page' className='font-semibold text-foreground'>
                            {t('common.footer.sendFeedback')}
                        </span>
                    ) : (
                        <Link
                            to='/feedback'
                            search={{ type: 'idea', from }}
                            className='rounded-sm underline underline-offset-[3px] decoration-footer-link-decoration outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50'
                        >
                            {t('common.footer.sendFeedback')}
                        </Link>
                    )}
                </p>

                <FoundBugButton className='col-start-3 justify-self-end' />
            </PageContainer>
        </footer>
    );
};
