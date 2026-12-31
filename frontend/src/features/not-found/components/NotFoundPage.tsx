import { Link, useNavigate } from '@tanstack/react-router';
import { Trans, useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { useFeedbackFrom } from '@/components/layout/use-feedback-from';
import { Button } from '@/components/ui/button';

const DIGIT_CLASS_NAME = 'relative z-10 font-heading text-[168px] leading-none font-medium tracking-[-0.04em] text-foreground';
const FEEDBACK_LINK_CLASS_NAME =
    'rounded-sm font-semibold text-primary-hover underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * The 404 page, for an address no route matches, to guests and signed-in users alike. The root route renders it where the
 * page would be, inside the same footer. The sun stands in for the 0 of 404; the tree under it is decoration.
 */
export const NotFoundPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const from = useFeedbackFrom();

    return (
        <>
            <AppHeader />
            <main className='mx-auto flex w-full max-w-[1024px] flex-col items-center gap-[22px] px-6 pt-14 pb-18 text-center'>
                <div role='img' aria-label={t('notFound.code')} className='flex items-center justify-center'>
                    <span className={DIGIT_CLASS_NAME}>4</span>
                    <span aria-hidden='true' className='relative mx-[30px] size-[140px] flex-none'>
                        <span className='absolute -inset-[26px] rounded-full bg-sun-r95' />
                        <span className='absolute -inset-2.5 rounded-full bg-not-found-sun-ring' />
                        <span className='absolute inset-2 rounded-full bg-sun shadow-not-found-sun' />
                    </span>
                    <span className={DIGIT_CLASS_NAME}>4</span>
                </div>

                <div className='-mt-[18px]'>
                    <svg width='120' height='96' viewBox='0 0 120 96' aria-hidden='true'>
                        <ellipse cx='60' cy='86' rx='46' ry='7' className='fill-not-found-ground' />
                        <path d='M24 84 C30 66 90 66 96 84 Z' strokeWidth='2' strokeLinejoin='round' className='fill-tree-soil stroke-tree-outline' />
                        <path d='M60 72 C60 60 59 52 60 42' fill='none' strokeWidth='3' strokeLinecap='round' className='stroke-logo-stem' />
                        <path
                            d='M60 50 C52 36 38 36 34 43 C39 53 52 56 60 50 Z'
                            strokeWidth='2'
                            strokeLinejoin='round'
                            className='fill-tree-leaf stroke-tree-outline'
                        />
                        <path
                            d='M60 46 C67 30 83 29 87 36 C83 47 69 52 60 46 Z'
                            strokeWidth='2'
                            strokeLinejoin='round'
                            className='fill-tree-leaf stroke-tree-outline'
                        />
                    </svg>
                </div>

                <p className='text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>{t('notFound.eyebrow')}</p>
                <h1 className='font-heading text-[40px] leading-[1.15] font-medium tracking-[-0.015em] text-foreground'>{t('notFound.title')}</h1>
                <p className='max-w-[520px] text-[17px] leading-[1.6] text-muted-foreground'>{t('notFound.body')}</p>

                <div className='mt-2 flex gap-3'>
                    <Button size='lg' className='px-[26px] text-[17px]' onClick={() => navigate({ to: '/' })}>
                        {t('notFound.goHome')}
                    </Button>
                </div>

                <p className='mt-1.5 text-sm text-muted-foreground'>
                    <Trans
                        i18nKey='notFound.feedback'
                        components={{ feedback: <Link to='/feedback' search={{ type: 'bug', from }} className={FEEDBACK_LINK_CLASS_NAME} /> }}
                    />
                </p>
            </main>
        </>
    );
};
