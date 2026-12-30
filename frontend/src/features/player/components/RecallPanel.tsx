import type { Ref } from 'react';
import { Eye, Lightbulb } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Kbd } from '@/features/player/components/Kbd';
import { cn } from '@/lib/utils';

type RecallPanelProps = {
    /** Draws the onboarding ring around "Show answer" (Tip 3). */
    isHighlighted: boolean;
    showAnswerRef: Ref<HTMLButtonElement>;
    onShowAnswer: () => void;
};

/** Stands in for the blocks of a recall-mode card until "Show answer": the user recalls the answer first. */
export const RecallPanel = ({ isHighlighted, showAnswerRef, onShowAnswer }: RecallPanelProps) => {
    const { t } = useTranslation();

    return (
        <div className='flex flex-col items-center gap-4 rounded-[18px] border-[1.5px] border-dashed border-info-border bg-recall-panel px-6 py-9 text-center'>
            <Lightbulb className='size-10 fill-recall-bulb-fill stroke-recall-bulb-stroke' aria-hidden />
            <div className='flex flex-col gap-1'>
                <h3 className='text-lg font-semibold'>{t('player.recall.title')}</h3>
                <p className='text-[15px] text-muted-foreground'>{t('player.recall.body')}</p>
            </div>
            <div className={cn('rounded-full p-1.5', isHighlighted && 'onboarding-ring')}>
                <Button ref={showAnswerRef} type='button' variant='reveal' size='lg' onClick={onShowAnswer}>
                    <Eye />
                    {t('player.recall.showAnswer')}
                </Button>
            </div>
            <p className='text-sm text-muted-foreground'>
                <Trans i18nKey='player.recall.shortcut' components={{ kbd: <Kbd /> }} />
            </p>
        </div>
    );
};
