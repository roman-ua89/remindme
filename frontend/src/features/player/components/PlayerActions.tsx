import type { Ref } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PlayerActionsProps = {
    disabled?: boolean;
    /** Draws the onboarding ring around the Skip / Done pair (Tip 3). */
    isHighlighted?: boolean;
    /** Lets the page focus Done, e.g. after Tip 3's "Got it". */
    doneButtonRef?: Ref<HTMLButtonElement>;
    onDone: () => void;
    onSkip: () => void;
};

const KBD_CLASS =
    'mx-0.5 inline-block min-w-6 rounded-md border border-input bg-card px-1.5 py-px text-center font-sans text-xs font-semibold text-foreground';

export const PlayerActions = ({ disabled = false, isHighlighted = false, doneButtonRef, onDone, onSkip }: PlayerActionsProps) => {
    return (
        <div className='flex flex-col items-center gap-4'>
            <div className={cn('flex flex-wrap items-center justify-center gap-3 rounded-full p-1.5', isHighlighted && 'onboarding-ring')}>
                <Button type='button' variant='secondary' size='lg' className='min-w-[160px]' onClick={onSkip} disabled={disabled}>
                    Skip
                </Button>
                <Button ref={doneButtonRef} type='button' variant='positive' size='lg' className='min-w-[200px]' onClick={onDone} disabled={disabled}>
                    Done
                </Button>
            </div>
            <p className='text-sm text-muted-foreground'>
                Press <kbd className={KBD_CLASS}>D</kbd> for Done or <kbd className={KBD_CLASS}>S</kbd> for Skip
            </p>
        </div>
    );
};
