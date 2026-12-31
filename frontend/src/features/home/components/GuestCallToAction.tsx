import { useNavigate } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { TreeIllustration } from '@/components/brand/TreeIllustration';
import { Button } from '@/components/ui/button';

/** Dark block at the foot of the guest Home: the last invitation to create an account, with a decorative tree. */
export const GuestCallToAction = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    return (
        <section
            aria-labelledby='guest-cta-title'
            className='relative flex items-center justify-between gap-8 overflow-hidden rounded-[28px] bg-foreground px-12 py-11 text-card'
        >
            <div aria-hidden='true' className='pointer-events-none absolute -top-[117px] -right-23 size-[360px] rounded-full bg-sun/8' />
            <div aria-hidden='true' className='pointer-events-none absolute -top-[54px] -right-6 size-56 rounded-full bg-sun/10' />

            <div className='relative flex max-w-[560px] flex-col gap-3.5'>
                <h2 id='guest-cta-title' className='font-heading text-[38px] leading-[1.15] font-medium tracking-[-0.015em]'>
                    {t('home.guest.cta.title')}
                </h2>
                <p className='text-[17px] leading-[1.6] text-card/80'>{t('home.guest.cta.text')}</p>
                <div className='mt-2'>
                    <Button
                        size='lg'
                        className='h-[50px] bg-card px-6 text-base text-foreground hover:bg-muted'
                        onClick={() => navigate({ to: '/', search: { auth: 'register' }, resetScroll: false })}
                    >
                        {t('home.guest.createAccount')}
                        <ArrowRight />
                    </Button>
                </div>
            </div>

            <div aria-hidden='true' className='relative mr-6 flex-none'>
                <TreeIllustration stage={6} className='size-40' />
            </div>
        </section>
    );
};
