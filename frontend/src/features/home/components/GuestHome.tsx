import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/button';
import { HowItWorks } from '@/features/home/components/HowItWorks';

/** Home page for guests: hero with a sign-up CTA, then the four-step "How it works" section. */
export const GuestHome = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <PageContainer className='flex flex-col items-center pt-12 pb-12 text-center'>
            <section className='flex w-full flex-col items-center'>
                <p className='mb-5 text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>{t('home.guest.eyebrow')}</p>
                <h1 className='max-w-[900px] font-heading text-[54px] leading-[1.1] font-medium tracking-[-0.02em] text-foreground'>
                    {t('home.guest.title')}
                </h1>
                <p className='mt-5 max-w-[640px] text-[23px] leading-[1.6] text-muted-foreground'>{t('home.guest.subtitle')}</p>
                <div className='mt-9 flex flex-col items-center gap-2.5'>
                    <Button size='xl' className='px-[34px] text-[21px]' onClick={() => navigate({ to: '/', search: { auth: 'register' } })}>
                        {t('home.guest.createAccount')}
                    </Button>
                    <span className='text-sm text-muted-foreground'>{t('home.guest.createAccountHint')}</span>
                </div>
            </section>

            <HowItWorks />
        </PageContainer>
    );
};
