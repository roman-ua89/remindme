import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { MemoryChip } from '@/features/entities/components/MemoryChip';
import type { MemoryState } from '@/features/entities/types';
import { FactChip } from '@/features/how-it-works/components/FactChip';
import { cn } from '@/lib/utils';

type NoteKey = 'remembered' | 'forgotten' | 'again' | 'gettingThere' | 'week' | 'still';

type Entry = {
    /** The day of the card's life; `null` is the last entry, six months later. */
    day: number | null;
    answer: 'done' | 'skip';
    state: MemoryState;
    step: number;
    note: NoteKey;
};

/** One card's six answers, from `memory-state.ts`: day 1, 4, 5, 8, 12 and six months later. */
const ENTRIES: Entry[] = [
    { day: 1, answer: 'done', state: 'learning', step: 1, note: 'remembered' },
    { day: 4, answer: 'skip', state: 'learning', step: 0, note: 'forgotten' },
    { day: 5, answer: 'done', state: 'learning', step: 1, note: 'again' },
    { day: 8, answer: 'done', state: 'learning', step: 2, note: 'gettingThere' },
    { day: 12, answer: 'done', state: 'memorized', step: 0, note: 'week' },
    { day: null, answer: 'done', state: 'memorized', step: 0, note: 'still' },
];

/**
 * One card, day by day, in six equal columns. Each column has the day and the answer at the top, a dot 111px down, then the
 * state and a note. The line runs through the centres of the dots, so a pill never touches a dot.
 */
export const TimelinePicture = () => {
    const { t } = useTranslation();

    return (
        <div>
            <div className='relative'>
                <span aria-hidden='true' className='absolute top-[118px] right-[8.333%] left-[8.333%] h-1 rounded-full bg-border' />
                <ol className='grid grid-cols-6'>
                    {ENTRIES.map((entry) => {
                        const isDone = entry.answer === 'done';

                        return (
                            <li key={entry.note} className='flex flex-col items-center px-1 text-center'>
                                <div className='flex h-[111px] flex-col items-center justify-start gap-2'>
                                    <span className='text-[13px] font-semibold text-foreground'>
                                        {entry.day ? t('howItWorks.timeline.day', { number: entry.day }) : t('howItWorks.timeline.later')}
                                    </span>
                                    {isDone ? (
                                        <span className='inline-flex h-[26px] max-w-full items-center gap-1.5 rounded-full bg-positive px-2.5 text-xs leading-tight font-semibold text-positive-foreground'>
                                            <Check aria-hidden='true' className='size-3 flex-none' strokeWidth={3} />
                                            {t('player.actions.done')}
                                        </span>
                                    ) : (
                                        <span className='inline-flex h-[26px] max-w-full items-center rounded-full border border-info-border bg-info px-2.5 text-xs leading-tight font-semibold text-info-foreground'>
                                            {t('player.actions.skip')}
                                        </span>
                                    )}
                                </div>
                                <span
                                    aria-hidden='true'
                                    className={cn('relative size-[18px] rounded-full ring-4 ring-card', isDone ? 'bg-stepper-done' : 'bg-block-link')}
                                />
                                <div className='mt-3 flex flex-col items-center gap-1.5'>
                                    <MemoryChip state={entry.state} step={entry.step} />
                                    <span className='text-xs leading-[1.4] text-muted-foreground'>
                                        {t(`howItWorks.timeline.notes.${entry.note}`)}
                                    </span>
                                </div>
                            </li>
                        );
                    })}
                </ol>
            </div>
            <div className='mt-5 flex flex-wrap gap-2.5'>
                <FactChip tone='muted'>{t('howItWorks.timeline.facts.once')}</FactChip>
                <FactChip tone='muted'>{t('howItWorks.timeline.facts.answer')}</FactChip>
                <FactChip tone='success'>{t('howItWorks.timeline.facts.memorized')}</FactChip>
            </div>
        </div>
    );
};
