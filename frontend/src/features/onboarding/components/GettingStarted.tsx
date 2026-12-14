import { Fragment, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, CheckIcon } from 'lucide-react';

import { useOnboarding } from '@/features/onboarding/hooks/use-onboarding';
import { findNextFocusable } from '@/features/onboarding/utils/find-next-focusable';
import { cn } from '@/lib/utils';

type GettingStartedPage = 'home' | 'categories' | 'topics' | 'entities' | 'constructor';

interface GettingStartedProps {
    page: GettingStartedPage;
}

type StepState = 'done' | 'current' | 'upcoming';

interface TipCopy {
    body: ReactNode;
    /** Link text; the link goes to the categories list. Only Home has one. */
    linkLabel?: string;
}

const STEP_LABELS = ['Create a category', 'Add a topic', 'Add an entity', 'Build a card'];

/** The step each page is on. Steps before it are done, steps after it are upcoming. */
const CURRENT_STEP: Record<GettingStartedPage, number> = {
    home: 1,
    categories: 1,
    topics: 2,
    entities: 3,
    constructor: 4,
};

const STEP_STATE_TEXT: Record<StepState, string> = {
    done: 'done',
    current: 'current step',
    upcoming: 'not started',
};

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

const Bold = ({ children }: { children: ReactNode }) => <b className='font-semibold text-foreground'>{children}</b>;

/** The Player's ▶ button. The glyph is hidden from screen readers; the visually hidden "(Play)" names the button. */
const PlayHint = () => (
    <>
        <b aria-hidden='true' className='font-semibold text-foreground'>
            ▶
        </b>
        <span className='sr-only'> (Play)</span>
    </>
);

const TIP1: Record<GettingStartedPage, TipCopy> = {
    home: {
        body: (
            <>
                <Bold>Welcome! Let’s plant your first card.</Bold> Everything in RemindMe lives in categories: the big subjects you want to remember.
                Start by creating one.
            </>
        ),
        linkLabel: 'Create my first category',
    },
    categories: {
        body: (
            <>
                Click <Bold>Add category</Bold> and give it a name. You can rename it later.
            </>
        ),
    },
    topics: {
        body: (
            <>
                Click <Bold>Add topic</Bold>. Topics split a category into smaller parts. Each topic holds your cards.
            </>
        ),
    },
    entities: {
        body: (
            <>
                Click <Bold>Add entity</Bold>. It opens the constructor, where you’ll build the card: a word, a fact, a code snippet.
            </>
        ),
    },
    constructor: {
        body: (
            <>
                <Bold>Build your first card.</Bold> Type a title, then add blocks from the panel on the right: <Bold>text</Bold>, <Bold>code</Bold>,{' '}
                <Bold>list</Bold> or <Bold>link</Bold>. Press <Bold>Save</Bold> when you’re done.
            </>
        ),
    },
};

const TIP2: Record<GettingStartedPage, TipCopy> = {
    home: {
        body: (
            <>
                Press <PlayHint /> next to a category, a topic or a card to revise it in the Player.
            </>
        ),
        linkLabel: 'Open my categories',
    },
    categories: {
        body: (
            <>
                Press <PlayHint /> next to a category to revise all its cards in the Player. The same button works on a topic or a single card.
            </>
        ),
    },
    topics: {
        body: (
            <>
                Press <PlayHint /> next to a topic to revise all its cards in the Player. The same button works on a category or a single card.
            </>
        ),
    },
    entities: {
        body: (
            <>
                Press <PlayHint /> next to it to revise it in the Player. The same button on a category or a topic starts the Player with all the
                cards inside it.
            </>
        ),
    },
    constructor: {
        body: (
            <>
                Save this card, then press <PlayHint /> next to any card, topic or category to revise it in the Player.
            </>
        ),
    },
};

const Stepper = ({ currentStep }: { currentStep: number }) => (
    <ol className='flex items-center gap-2.5'>
        {STEP_LABELS.map((label, index) => {
            const step = index + 1;
            const state: StepState = step < currentStep ? 'done' : step === currentStep ? 'current' : 'upcoming';
            const isConnectorDone = step - 1 < currentStep;

            return (
                <Fragment key={label}>
                    {step > 1 && (
                        <li aria-hidden='true' className={cn('h-0.5 min-w-4 flex-1', isConnectorDone ? 'bg-stepper-done' : 'bg-stepper-line')} />
                    )}
                    <li aria-current={state === 'current' ? 'step' : undefined} className='flex flex-none items-center gap-2'>
                        <span className={cn(CIRCLE_CLASS_NAME, CIRCLE_STATE_CLASS_NAMES[state])}>
                            {state === 'done' ? <CheckIcon size={13} strokeWidth={3} aria-hidden='true' /> : step}
                        </span>
                        <span className={cn('text-sm', LABEL_STATE_CLASS_NAMES[state])}>{label}</span>
                        <span className='sr-only'>({STEP_STATE_TEXT[state]})</span>
                    </li>
                </Fragment>
            );
        })}
    </ol>
);

/** The first-run tip for a page: the "Getting started" stepper (Tip 1) or "Ready to revise" (Tip 2). Renders nothing when no tip applies. */
export const GettingStarted = ({ page }: GettingStartedProps) => {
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

    const isTip2 = tip === 2;
    const label = isTip2 ? 'Ready to revise' : 'Getting started';
    const copy = isTip2 ? TIP2[page] : TIP1[page];

    const handleGotIt = () => {
        focusAfterDismissRef.current = findNextFocusable(sectionRef.current);
        dismiss();
    };

    return (
        <section
            ref={sectionRef}
            aria-label={label}
            className={cn(
                'flex flex-col gap-3.5 rounded-[18px] border bg-card px-5 py-4 shadow-[0_6px_18px_rgba(46,38,32,0.05)]',
                isTip2 && 'border-positive-soft-border',
            )}
        >
            <div className='flex items-center justify-between gap-4'>
                <span className={cn('text-xs font-semibold uppercase tracking-[0.1em]', isTip2 ? 'text-positive-hover' : 'text-primary-hover')}>
                    {label}
                </span>
                <button type='button' onClick={handleGotIt} className='text-[13px] text-muted-foreground hover:text-foreground'>
                    Got it
                </button>
            </div>

            {isTip2 ? null : <Stepper currentStep={CURRENT_STEP[page]} />}

            <div
                className={cn(
                    'flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-[15px] leading-normal text-tip-foreground',
                    isTip2 ? 'bg-positive-soft' : 'bg-background',
                )}
            >
                <p className='flex-1'>
                    {isTip2 ? (
                        <>
                            <Bold>Now you have something to revise.</Bold>{' '}
                        </>
                    ) : null}
                    {copy.body}
                </p>
                {copy.linkLabel ? (
                    <Link to='/categories' className='inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary-hover'>
                        {copy.linkLabel}
                        <ArrowRightIcon size={14} aria-hidden='true' />
                    </Link>
                ) : null}
            </div>
        </section>
    );
};
