import { useEffect, useRef, useState } from 'react';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Check, Eye, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** Keys under `home.example.subjects` in the locale files, in the order of the chips. */
const SUBJECTS = ['history', 'biology', 'code'] as const;

type Subject = (typeof SUBJECTS)[number];

/** Term only, then the answer with its two buttons, then the closing line with "Try again". */
type Phase = 'term' | 'answer' | 'done';

/**
 * One example, played like a card in the Player: the term first, then the answer. Nothing is saved.
 * Every step removes the button that was pressed, so the focus moves on to what replaced it.
 */
const ExampleCardFace = ({ subject }: { subject: Subject }) => {
    const { t } = useTranslation();
    const [phase, setPhase] = useState<Phase>('term');
    const focusTargetRef = useRef<HTMLElement | null>(null);
    const shouldMoveFocusRef = useRef(false);

    useEffect(() => {
        if (!shouldMoveFocusRef.current) return;

        shouldMoveFocusRef.current = false;
        focusTargetRef.current?.focus({ preventScroll: true });
    }, [phase]);

    const goTo = (nextPhase: Phase) => {
        shouldMoveFocusRef.current = true;
        setPhase(nextPhase);
    };

    const setFocusTarget = (element: HTMLElement | null) => {
        focusTargetRef.current = element;
    };

    // The minimum heights fit the tallest example in both languages, so the page doesn't jump between examples and phases.
    return (
        <article
            aria-label={t('home.example.label')}
            className='flex min-h-[330px] flex-col gap-3 rounded-[22px] border border-border bg-card px-6 py-5.5 text-left shadow-[0_14px_34px_rgba(46,38,32,0.10)]'
        >
            <div className='flex items-center justify-between gap-2.5'>
                <span className='text-[13px] text-muted-foreground'>{t(`home.example.subjects.${subject}.path`)}</span>
                <span className='inline-flex h-6 flex-none items-center rounded-full bg-example px-2.5 text-xs font-semibold text-example-foreground'>
                    {t('home.example.badge')}
                </span>
            </div>

            <h3 className={cn('min-h-[2.4em] text-[26px] leading-[1.2] font-medium', subject === 'code' ? 'font-code' : 'font-heading')}>
                {t(`home.example.subjects.${subject}.term`)}
            </h3>

            {/* The keys keep React from reusing the panel's element for the answer: its padding and border would then animate away. */}
            {phase === 'term' ? (
                <div
                    key='recall'
                    className='flex flex-1 flex-col items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-dashed border-info-border bg-recall-panel p-4 text-center'
                >
                    <div className='flex flex-col gap-0.5'>
                        <p className='font-semibold'>{t('player.recall.title')}</p>
                        <p className='text-sm text-muted-foreground'>{t('home.example.recallHint')}</p>
                    </div>
                    <Button ref={setFocusTarget} type='button' variant='reveal' className='text-[15px]' onClick={() => goTo('answer')}>
                        <Eye />
                        {t('player.recall.showAnswer')}
                    </Button>
                </div>
            ) : (
                <div key='answer' className='flex flex-1 animate-in flex-col justify-between gap-3 duration-200 fade-in-0 motion-reduce:animate-none'>
                    <p ref={phase === 'answer' ? setFocusTarget : undefined} tabIndex={-1} className='text-[15px] leading-[1.55] outline-none'>
                        {t(`home.example.subjects.${subject}.answer`)}
                    </p>

                    {phase === 'answer' ? (
                        <div className='flex gap-2.5'>
                            <Button type='button' variant='secondary' className='flex-1 text-[15px]' onClick={() => goTo('done')}>
                                {t('player.actions.skip')}
                            </Button>
                            <Button type='button' variant='positive' className='flex-1 text-[15px]' onClick={() => goTo('done')}>
                                <Check />
                                {t('player.actions.done')}
                            </Button>
                        </div>
                    ) : (
                        <div className='flex items-center justify-between gap-3 rounded-xl bg-positive-soft px-3.5 py-3 text-sm font-semibold'>
                            <p id='example-card-done' className='text-success-foreground'>
                                {t('home.example.done')}
                            </p>
                            <button
                                ref={setFocusTarget}
                                type='button'
                                aria-describedby='example-card-done'
                                className='inline-flex flex-none items-center gap-1.5 rounded-sm text-primary-hover underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50'
                                onClick={() => goTo('term')}
                            >
                                <RotateCcw className='size-4' aria-hidden />
                                {t('home.example.tryAgain')}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </article>
    );
};

/** A card to try before making one, with a switch that shows the subject is the user's choice. Picking a subject starts its example over. */
export const ExampleCard = ({ className }: { className?: string }) => {
    const { t } = useTranslation();
    const [subject, setSubject] = useState<Subject>('history');

    return (
        <div className={cn('flex w-full max-w-[420px] flex-col gap-3', className)}>
            <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2'>
                <span className='text-sm whitespace-nowrap text-muted-foreground'>{t('home.example.choose')}</span>
                <RadioGroup<Subject> value={subject} onValueChange={setSubject} aria-label={t('home.example.subjectLabel')} className='flex gap-1.5'>
                    {SUBJECTS.map((option) => (
                        <Radio.Root
                            key={option}
                            value={option}
                            className='inline-flex h-9 cursor-pointer items-center rounded-full border border-border bg-card px-4 text-sm font-semibold text-muted-foreground transition-colors outline-none select-none data-unchecked:hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none data-checked:border-info-border data-checked:bg-info data-checked:text-info-foreground'
                        >
                            {t(`home.example.subjects.${option}.chip`)}
                        </Radio.Root>
                    ))}
                </RadioGroup>
            </div>

            <ExampleCardFace key={subject} subject={subject} />
        </div>
    );
};
