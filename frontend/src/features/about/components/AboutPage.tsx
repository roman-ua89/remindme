import { Link, useNavigate } from '@tanstack/react-router';
import { Trans, useTranslation } from 'react-i18next';

import { TreeIllustration } from '@/components/brand/TreeIllustration';
import { AppHeader } from '@/components/layout/AppHeader';
import { useFeedbackFrom } from '@/components/layout/use-feedback-from';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { cn } from '@/lib/utils';

/** The three steps. The number badges use the colours of the Home steps (HowItWorks). */
const STEPS = [
    { key: 'make', badgeClassName: 'bg-block-link-soft text-block-link' },
    { key: 'recall', badgeClassName: 'bg-block-code-soft text-block-code' },
    { key: 'stick', badgeClassName: 'bg-block-list-soft text-block-list' },
] as const;

/** The four points, each with its dot colour. */
const PRINCIPLES = [
    { key: 'content', dotClassName: 'bg-drop' },
    { key: 'short', dotClassName: 'bg-about-dot-violet' },
    { key: 'calm', dotClassName: 'bg-about-dot-amber' },
    { key: 'private', dotClassName: 'bg-tree-leaf' },
] as const;

const SECTION_TITLE_CLASS_NAME = 'mb-5 font-heading text-[30px] font-medium tracking-[-0.01em] text-foreground';
const BODY_CLASS_NAME = 'text-[18px] leading-[1.7] text-about-prose';
const FEEDBACK_LINK_CLASS_NAME =
    'rounded-sm text-primary-hover underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * The About page: what RemindMe is, why it exists, how it works, the tree, the principles and a closing call to action.
 * "See how it works" has no onClick, link or disabled state on purpose: a click does nothing.
 * "Log in" waits until the current user has loaded and shows only to a guest.
 */
export const AboutPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const from = useFeedbackFrom();
    const { data: user, isPending } = useCurrentUser();
    const showLogIn = !isPending && !user;

    return (
        <>
            <AppHeader />
            <main className='mx-auto w-full max-w-[760px] px-6 pt-18 pb-22'>
                <section className='flex flex-col items-center text-center'>
                    <p className='mb-5 text-[13px] font-semibold tracking-[0.12em] text-primary-hover uppercase'>{t('about.eyebrow')}</p>
                    <h1 className='font-heading text-[48px] text-balance leading-[1.12] font-medium tracking-[-0.02em] text-foreground'>
                        {t('about.title')}
                    </h1>
                    <p className='mt-5 max-w-[600px] text-xl leading-[1.6] text-muted-foreground'>{t('about.intro')}</p>
                </section>

                <section aria-labelledby='about-why-title' className='mt-16'>
                    <h2 id='about-why-title' className={SECTION_TITLE_CLASS_NAME}>
                        {t('about.why.title')}
                    </h2>
                    <div className='flex flex-col gap-[18px]'>
                        <p className={BODY_CLASS_NAME}>{t('about.why.fades')}</p>
                        <p className={BODY_CLASS_NAME}>{t('about.why.secondHalf')}</p>
                        <p className={BODY_CLASS_NAME}>{t('about.why.habit')}</p>
                    </div>
                </section>

                <section aria-labelledby='about-how-title' className='mt-16'>
                    <h2 id='about-how-title' className={SECTION_TITLE_CLASS_NAME}>
                        {t('about.howItWorks.title')}
                    </h2>
                    <ol className='grid list-none grid-cols-3 gap-4'>
                        {STEPS.map((step, index) => (
                            <li key={step.key} className='flex flex-col gap-2.5 rounded-[18px] border border-border bg-card px-5 py-[22px]'>
                                <span
                                    aria-hidden='true'
                                    className={cn(
                                        'inline-flex size-8 items-center justify-center rounded-full text-[15px] font-semibold',
                                        step.badgeClassName,
                                    )}
                                >
                                    {index + 1}
                                </span>
                                <h3 className='font-heading text-[17px] font-semibold text-foreground'>
                                    {t(`about.howItWorks.steps.${step.key}.title`)}
                                </h3>
                                <p className='text-[15px] leading-[1.55] text-muted-foreground'>{t(`about.howItWorks.steps.${step.key}.text`)}</p>
                            </li>
                        ))}
                    </ol>
                </section>

                <section
                    aria-labelledby='about-tree-title'
                    className='mt-16 flex items-center gap-7 rounded-[22px] border border-positive-soft-border bg-positive-soft p-7'
                >
                    <TreeIllustration stage={1} className='size-[120px] flex-none' />
                    <div className='flex flex-col'>
                        <h2 id='about-tree-title' className='mb-2.5 font-heading text-2xl font-medium text-foreground'>
                            {t('about.tree.title')}
                        </h2>
                        <p className='text-base leading-[1.65] text-about-prose'>{t('about.tree.text')}</p>
                    </div>
                </section>

                <section aria-labelledby='about-principles-title' className='mt-16'>
                    <h2 id='about-principles-title' className={SECTION_TITLE_CLASS_NAME}>
                        {t('about.principles.title')}
                    </h2>
                    <ul className='grid list-none grid-cols-2 gap-x-8 gap-y-3.5'>
                        {PRINCIPLES.map((principle) => (
                            <li key={principle.key} className='flex gap-3'>
                                <span aria-hidden='true' className={cn('mt-2.5 size-1.5 flex-none rounded-full', principle.dotClassName)} />
                                <span className='text-base leading-[1.6] text-about-prose'>
                                    <Trans
                                        i18nKey={`about.principles.${principle.key}`}
                                        components={{ strong: <strong className='font-semibold text-foreground' /> }}
                                    />
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <section
                    aria-labelledby='about-cta-title'
                    className='mt-18 flex flex-col items-center gap-[18px] rounded-[24px] border border-about-panel-border bg-about-panel px-8 py-10 text-center'
                >
                    <h2 id='about-cta-title' className='font-heading text-[28px] font-medium text-foreground'>
                        {t('about.cta.title')}
                    </h2>
                    <div className='flex items-center gap-3'>
                        {/* On purpose: no onClick, link or disabled state, so a click on "See how it works" does nothing. */}
                        <Button variant='positive' size='lg'>
                            {t('about.cta.seeHowItWorks')}
                        </Button>
                        {showLogIn ? (
                            <Button variant='secondary' size='lg' onClick={() => navigate({ to: '/', search: { auth: 'login' } })}>
                                {t('about.cta.logIn')}
                            </Button>
                        ) : null}
                    </div>
                    <p className='text-sm text-muted-foreground'>
                        <Trans
                            i18nKey='about.cta.feedback'
                            components={{
                                feedback: <Link to='/feedback' search={{ type: 'idea', from }} className={FEEDBACK_LINK_CLASS_NAME} />,
                            }}
                        />
                    </p>
                </section>
            </main>
        </>
    );
};
