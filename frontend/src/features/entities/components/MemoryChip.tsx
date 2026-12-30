import { CheckIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { MemoryState } from '@/features/entities/types';
import { cn } from '@/lib/utils';

type MemoryChipProps = {
    state: MemoryState;
    /** Filled dots, 0 to 2; read only for learning cards */
    step: number;
};

const chipClassName: Record<MemoryState, string> = {
    new: 'bg-memory-new-soft text-muted-foreground',
    learning: 'bg-info text-info-foreground',
    memorized: 'bg-success text-success-foreground',
};

const StepDots = ({ step }: { step: number }) => (
    <span aria-hidden='true' className='inline-flex gap-[3px]'>
        {[1, 2, 3].map((dot) => (
            <span key={dot} className={cn('size-1.5 rounded-full', dot <= step ? 'bg-info-foreground' : 'bg-info-border')} />
        ))}
    </span>
);

/** The state of a card: "New", "Learning" with its dots, or "Memorized" with a tick. The dots and the tick are decoration; the step is read as text. */
export const MemoryChip = ({ state, step }: MemoryChipProps) => {
    const { t } = useTranslation();

    return (
        <span
            className={cn(
                'inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
                chipClassName[state],
            )}
        >
            {state === 'memorized' ? <CheckIcon aria-hidden='true' className='size-3' /> : null}
            <span>{t(`memory.chip.${state}`)}</span>
            {state === 'learning' ? <StepDots step={step} /> : null}
            {state === 'learning' ? <span className='sr-only'>{t('memory.step', { step })}</span> : null}
        </span>
    );
};
