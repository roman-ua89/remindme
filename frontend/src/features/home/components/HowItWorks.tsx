import { useTranslation } from 'react-i18next';

import step1En from '@/assets/onboarding/step-1.en.png';
import step1Uk from '@/assets/onboarding/step-1.uk.png';
import step2En from '@/assets/onboarding/step-2.en.png';
import step2Uk from '@/assets/onboarding/step-2.uk.png';
import step3En from '@/assets/onboarding/step-3.en.png';
import step3Uk from '@/assets/onboarding/step-3.uk.png';
import { TreeIllustration } from '@/components/brand/TreeIllustration';
import { cn } from '@/lib/utils';

type Step = {
    /** Key under `home.howItWorks.steps` in the locale files. */
    key: 'make' | 'recall' | 'stick';
    /** One picture per language, chosen by the current language. */
    picture: { uk: string; en: string };
    /** Number badge colours, borrowed from the block palette. */
    badgeClassName: string;
};

const STEPS: Step[] = [
    {
        key: 'make',
        picture: { uk: step1Uk, en: step1En },
        badgeClassName: 'bg-block-link-soft text-block-link',
    },
    {
        key: 'recall',
        picture: { uk: step2Uk, en: step2En },
        badgeClassName: 'bg-block-code-soft text-block-code',
    },
    {
        key: 'stick',
        picture: { uk: step3Uk, en: step3En },
        badgeClassName: 'bg-block-list-soft text-block-list',
    },
];

/** Guest Home "How it works": three steps, each tile zooms on hover or keyboard focus. */
export const HowItWorks = () => {
    const { t, i18n } = useTranslation();
    const language = i18n.language === 'uk' ? 'uk' : 'en';

    return (
        <section id='how-it-works' aria-labelledby='how-it-works-title' className='flex w-full flex-col gap-7'>
            <div className='flex flex-col items-center gap-2.5 text-center'>
                <p className='text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>{t('home.howItWorks.eyebrow')}</p>
                <h2 id='how-it-works-title' className='font-heading text-[38px] leading-[1.15] font-medium tracking-[-0.015em] text-foreground'>
                    {t('home.howItWorks.title')}
                </h2>
            </div>

            <ol className='grid list-none grid-cols-3 gap-4 text-left'>
                {STEPS.map((step, index) => (
                    <li
                        key={step.key}
                        tabIndex={0}
                        className={cn(
                            'relative z-[1] flex cursor-zoom-in flex-col gap-4 rounded-[20px] border border-border bg-card p-4 outline-none',
                            'origin-top transition-[transform,box-shadow] duration-[220ms] ease-out first:origin-top-left last:origin-top-right motion-reduce:transition-none',
                            'hover:z-[5] hover:scale-[1.4] hover:shadow-[0_24px_48px_rgba(46,38,32,0.18)]',
                            'focus-visible:z-[5] focus-visible:scale-[1.4] focus-visible:shadow-[0_24px_48px_rgba(46,38,32,0.18)]',
                        )}
                    >
                        <div className='relative'>
                            <img
                                src={step.picture[language]}
                                alt={t(`home.howItWorks.steps.${step.key}.imageAlt`)}
                                width={1024}
                                height={620}
                                loading={index === 0 ? 'eager' : 'lazy'}
                                className='aspect-[1024/620] w-full rounded-[12px] border border-stepper-line shadow-[0_8px_20px_rgba(46,38,32,0.08)]'
                            />
                            {index === 2 && (
                                <div aria-hidden='true' className='absolute -right-2.5 -bottom-3.5'>
                                    <TreeIllustration stage={3} className='size-[78px]' />
                                </div>
                            )}
                        </div>

                        <div className='flex items-start gap-3'>
                            <span
                                aria-hidden='true'
                                className={cn(
                                    'inline-flex size-7 flex-none items-center justify-center rounded-full text-[13px] font-semibold',
                                    step.badgeClassName,
                                )}
                            >
                                {index + 1}
                            </span>
                            <div className='flex flex-col gap-1.5'>
                                <h3 className='font-heading text-[17px] font-semibold text-foreground'>
                                    {t(`home.howItWorks.steps.${step.key}.title`)}
                                </h3>
                                <p className='text-[15px] leading-[1.55] text-muted-foreground'>{t(`home.howItWorks.steps.${step.key}.text`)}</p>
                            </div>
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
};
