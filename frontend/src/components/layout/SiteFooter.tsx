import { Link } from '@tanstack/react-router';
import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';

import { SproutLogo } from '@/components/brand/SproutLogo';
import { FoundBugButton } from '@/components/layout/FoundBugButton';
import { PageContainer } from '@/components/layout/PageContainer';
import { useFeedbackFrom } from '@/components/layout/use-feedback-from';
import { APP_VERSION } from '@/lib/app-version';
import { scrollToSection } from '@/lib/scroll-to-section';

const LINK_CLASS_NAME = 'rounded-sm text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * On the page that has the steps, the link scrolls to them, as the hero button does, on every click. From another page
 * the link is not prevented, so it navigates to the Home with the hash and the router scrolls there. A click with a
 * modifier key keeps the browser's own behaviour, such as a new tab.
 */
const onHowItWorksClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (scrollToSection('how-it-works')) event.preventDefault();
};

/** Footer of the guest Home: logo, Product and Help columns, then the version line with "Found a bug?". Other pages keep AppFooter. */
export const SiteFooter = () => {
    const { t } = useTranslation();
    const from = useFeedbackFrom();

    return (
        <footer className='mt-6 border-t border-border'>
            <PageContainer className='grid grid-cols-[2fr_1fr_1fr] gap-8 pt-10 pb-7'>
                <div className='flex max-w-[320px] flex-col gap-2.5'>
                    <SproutLogo className='text-xl' />
                    <p className='text-sm leading-[1.6] text-muted-foreground'>{t('common.footer.tagline')}</p>
                </div>

                <div className='flex flex-col gap-2.5'>
                    <span className='text-[13px] font-semibold text-foreground'>{t('common.footer.product')}</span>
                    <Link to='/' hash='how-it-works' className={LINK_CLASS_NAME} onClick={onHowItWorksClick}>
                        {t('common.footer.howItWorks')}
                    </Link>
                    {/* Not built yet: no href, so a click does nothing and the address stays. */}
                    <a role='link' aria-disabled='true' className='cursor-default text-sm text-muted-foreground'>
                        {t('common.footer.whatsNew')}
                    </a>
                </div>

                <div className='flex flex-col gap-2.5'>
                    <span className='text-[13px] font-semibold text-foreground'>{t('common.footer.help')}</span>
                    <Link to='/feedback' search={{ type: 'idea', from }} className={LINK_CLASS_NAME}>
                        {t('common.footer.sendFeedback')}
                    </Link>
                    {/* Not built yet: no href, so a click does nothing and the address stays. */}
                    <a role='link' aria-disabled='true' className='cursor-default text-sm text-muted-foreground'>
                        {t('common.footer.about')}
                    </a>
                </div>
            </PageContainer>

            <PageContainer className='pb-7'>
                <div className='flex items-center justify-between gap-4 border-t border-stepper-upcoming pt-4 text-[13px] text-muted-foreground'>
                    <p>
                        {t('common.footer.copyright')}
                        <span aria-hidden='true' className='mx-1.5'>
                            {t('common.footer.separator')}
                        </span>
                        {t('common.footer.version', { version: APP_VERSION })}
                    </p>
                    <FoundBugButton />
                </div>
            </PageContainer>
        </footer>
    );
};
