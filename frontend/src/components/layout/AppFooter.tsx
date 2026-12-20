import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { Bug } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PageContainer } from '@/components/layout/PageContainer';
import { APP_VERSION } from '@/lib/app-version';

/**
 * The `from` the feedback page gets: the current path and search. On the feedback page itself the `from` it already has is kept,
 * so a send or Back still returns the user to the page they came from.
 */
const useFeedbackFrom = () => {
    const { pathname, searchStr, search } = useRouterState({ select: (state) => state.location });

    if (pathname === '/feedback') return typeof search.from === 'string' ? search.from : undefined;
    return `${pathname}${searchStr}`;
};

/** Shared footer, rendered once in `routes/__root.tsx`: it scrolls with the page and is not fixed. */
export const AppFooter = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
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

                <button
                    type='button'
                    className='group col-start-3 inline-flex h-9 shrink-0 items-center justify-self-end gap-[7px] rounded-full border border-border bg-card pr-3.5 pl-3 text-[13px] font-semibold text-muted-foreground shadow-footer-pill transition-colors outline-none hover:border-input hover:text-foreground focus-visible:border-input focus-visible:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50'
                    onClick={() => void navigate({ to: '/feedback', search: { type: 'bug', from } })}
                >
                    <Bug className='size-[15px] shrink-0 text-footer-pill-icon transition-colors group-hover:text-block-code group-focus-visible:text-block-code' />
                    {t('common.footer.foundBug')}
                </button>
            </PageContainer>
        </footer>
    );
};
