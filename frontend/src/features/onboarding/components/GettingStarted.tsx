import { Fragment, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { CheckIcon } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';
import { findNextFocusable } from '@/features/onboarding/utils/find-next-focusable';
import { cn } from '@/lib/utils';

type GettingStartedPage = 'home' | 'categories' | 'topics' | 'entities' | 'constructor';

interface GettingStartedProps {
    page: GettingStartedPage;
}

type StepState = 'done' | 'current' | 'upcoming';

type StepKey = 'makeCard' | 'recallIt' | 'makeItStick';

const STEP_KEYS: StepKey[] = ['makeCard', 'recallIt', 'makeItStick'];

const CIRCLE_CLASS_NAME = 'inline-flex size-[26px] items-center justify-center rounded-full text-[13px] font-semibold';

const CIRCLE_STATE_CLASS_NAMES: Record<StepState, string> = {
    done: 'bg-stepper-done text-white',
    current: 'bg-primary text-primary-foreground',
    upcoming: 'bg-stepper-upcoming text-muted-foreground',
};

const LABEL_STATE_CLASS_NAMES: Record<StepState, string> = {
    done: 'font-medium text-foreground',
    current: 'font-semibold text-foreground',
    upcoming: 'font-medium text-muted-foreground',
};

const Bold = ({ children }: { children?: ReactNode }) => <b className='font-semibold text-foreground'>{children}</b>;

/** The Player's ▶ button. The glyph is hidden from screen readers; the visually hidden name in brackets names the button. */
const PlayHint = () => {
    const { t } = useTranslation();

    return (
        <>
            <b aria-hidden='true' className='font-semibold text-foreground'>
                ▶
            </b>
            <span className='sr-only'> ({t('onboarding.playName')})</span>
        </>
    );
};

/** The tags used in the tip texts: `<bold>` is emphasis, `<play>` is the Player's ▶ button, `<glyph>` hides a ▶ inside a bold name from screen readers. */
const TIP_COMPONENTS = { bold: <Bold />, play: <PlayHint />, glyph: <span aria-hidden='true' /> };

/** The three steps of the loop. Steps before `currentStep` are done, `currentStep` is current, the rest are upcoming. */
const Stepper = ({ currentStep }: { currentStep: number }) => {
    const { t } = useTranslation();

    return (
        <ol className='flex items-center gap-2.5'>
            {STEP_KEYS.map((stepKey, index) => {
                const step = index + 1;
                const state: StepState = step < currentStep ? 'done' : step === currentStep ? 'current' : 'upcoming';
                const isConnectorDone = step - 1 < currentStep;

                return (
                    <Fragment key={stepKey}>
                        {step > 1 && (
                            <li aria-hidden='true' className={cn('h-0.5 min-w-4 flex-1', isConnectorDone ? 'bg-stepper-done' : 'bg-stepper-line')} />
                        )}
                        <li aria-current={state === 'current' ? 'step' : undefined} className='flex flex-none items-center gap-2'>
                            <span className={cn(CIRCLE_CLASS_NAME, CIRCLE_STATE_CLASS_NAMES[state])}>
                                {state === 'done' ? <CheckIcon size={13} strokeWidth={3} aria-hidden='true' /> : step}
                            </span>
                            <span className={cn('text-sm', LABEL_STATE_CLASS_NAMES[state])}>{t(`onboarding.steps.${stepKey}`)}</span>
                            <span className='sr-only'>({t(`onboarding.stepState.${state}`)})</span>
                        </li>
                    </Fragment>
                );
            })}
        </ol>
    );
};

/** The first-run tip for a page: the "Getting started" stepper, on step 1 for Tip 1 and on step 2 for Tip 2. Renders nothing when no tip applies. */
export const GettingStarted = ({ page }: GettingStartedProps) => {
    const { t } = useTranslation();
    const { tip, dismiss } = useOnboarding();
    const sectionRef = useRef<HTMLElement>(null);
    const focusAfterDismissRef = useRef<HTMLElement | null>(null);

    // "Got it" removes the tip in the render that follows; focus then moves to the element that came after the tip.
    useEffect(() => {
        const target = focusAfterDismissRef.current;
        if (tip !== null || !target) return;

        focusAfterDismissRef.current = null;
        target.focus();
    }, [tip]);

    if (tip === null) return null;

    const handleGotIt = () => {
        focusAfterDismissRef.current = findNextFocusable(sectionRef.current);
        dismiss();
    };

    return (
        <section
            ref={sectionRef}
            aria-label={t('onboarding.gettingStarted')}
            className='flex flex-col gap-3.5 rounded-[18px] border bg-card px-5 py-4 shadow-[0_6px_18px_rgba(46,38,32,0.05)]'
        >
            <div className='flex items-center justify-between gap-4'>
                <span className='text-xs font-semibold uppercase tracking-[0.1em] text-primary-hover'>{t('onboarding.gettingStarted')}</span>
                <button type='button' onClick={handleGotIt} className='text-[13px] text-muted-foreground hover:text-foreground'>
                    {t('onboarding.gotIt')}
                </button>
            </div>

            <Stepper currentStep={tip} />

            <div className='flex items-center gap-3.5 rounded-xl bg-background px-3.5 py-3 text-[15px] leading-normal text-tip-foreground'>
                <p className='flex-1'>
                    <Trans i18nKey={`onboarding.tip${tip}.${page}.body`} components={TIP_COMPONENTS} />
                </p>
            </div>
        </section>
    );
};
