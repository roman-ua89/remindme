import { useNavigate } from '@tanstack/react-router';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { ExampleCard } from '@/features/home/components/ExampleCard';
import { GuestCallToAction } from '@/features/home/components/GuestCallToAction';
import { HowItWorks } from '@/features/home/components/HowItWorks';
import { scrollToSection } from '@/lib/scroll-to-section';

/** Home page for guests: split hero with the example card, the three-step "How it works", then the sign-up block. */
export const GuestHome = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <PageContainer className='flex flex-col gap-22 pt-14'>
            <section className='grid items-center gap-14 lg:grid-cols-[1fr_420px]'>
                <div className='flex flex-col gap-[22px]'>
                    <p className='text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>{t('home.guest.eyebrow')}</p>
                    <h1 className='font-heading text-[56px] leading-[1.05] font-medium tracking-[-0.025em] text-foreground'>
                        {t('home.guest.title')}
                    </h1>
                    <p className='text-[19px] leading-[1.6] text-muted-foreground'>{t('home.guest.subtitle')}</p>
                    <div className='flex flex-wrap gap-3'>
                        <Button
                            size='lg'
                            className='h-[50px] px-6 text-base'
                            onClick={() => navigate({ to: '/', search: { auth: 'register' }, resetScroll: false })}
                        >
                            {t('home.guest.createAccount')}
                            <ArrowRight />
                        </Button>
                        <Button variant='outline' size='lg' className='h-[50px] px-5 text-base' onClick={() => scrollToSection('how-it-works')}>
                            {t('home.guest.seeHowItWorks')}
                            <ArrowDown />
                        </Button>
                    </div>
                    <span className='text-sm text-muted-foreground'>{t('home.guest.createAccountHint')}</span>
                </div>

                <div className='flex flex-col items-center gap-2.5'>
                    <ExampleCard />
                    <span className='text-[13px] text-muted-foreground'>{t('home.guest.tryIt')}</span>
                </div>
            </section>

            <HowItWorks />
            <GuestCallToAction />
        </PageContainer>
    );
};
