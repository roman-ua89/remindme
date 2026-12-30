import type { Ref } from 'react';
import { Check } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Kbd } from '@/features/player/components/Kbd';
import { cn } from '@/lib/utils';

type PlayerActionsProps = {
    /** Done and Skip are off while a Done / Skip request runs. */
    disabled?: boolean;
    /** The answer is still hidden: Done and Skip are off and the hint says why. */
    locked?: boolean;
    /** The card was already answered today: the hint says a new drop is not due, in place of the keys. */
    answeredToday?: boolean;
    /** Draws the onboarding ring around the Skip / Done pair (Tip 3). */
    isHighlighted?: boolean;
    /** Lets the page focus Done, e.g. after Tip 3's "Got it". */
    doneButtonRef?: Ref<HTMLButtonElement>;
    onDone: () => void;
    onSkip: () => void;
};

export const PlayerActions = ({
    disabled = false,
    locked = false,
    answeredToday = false,
    isHighlighted = false,
    doneButtonRef,
    onDone,
    onSkip,
}: PlayerActionsProps) => {
    const { t } = useTranslation();
    const isOff = disabled || locked;

    return (
        <div className='flex flex-col items-center gap-4'>
            <div className={cn('flex flex-wrap items-center justify-center gap-3 rounded-full p-1.5', isHighlighted && 'onboarding-ring')}>
                <Button type='button' variant='secondary' size='lg' className='min-w-[160px]' onClick={onSkip} disabled={isOff}>
                    {t('player.actions.skip')}
                </Button>
                <Button ref={doneButtonRef} type='button' variant='positive' size='lg' className='min-w-[200px]' onClick={onDone} disabled={isOff}>
                    <Check />
                    {t('player.actions.done')}
                </Button>
            </div>
            <p className='text-sm text-muted-foreground'>
                {locked ? (
                    t('player.actions.locked')
                ) : answeredToday ? (
                    t('player.actions.answeredToday')
                ) : (
                    <Trans i18nKey='player.actions.shortcuts' components={{ kbd: <Kbd /> }} />
                )}
            </p>
        </div>
    );
};
