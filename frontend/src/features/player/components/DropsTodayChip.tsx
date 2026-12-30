import { Droplet } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useScore } from '@/features/score/queries/use-score';

/** Player pill with today's drops (the cards recalled today). Renders nothing until the score has loaded. */
export const DropsTodayChip = () => {
    const { t } = useTranslation();
    const { data: score } = useScore();

    if (!score) {
        return null;
    }

    return (
        <div
            className='flex h-11 items-center gap-2 rounded-full bg-info px-4 text-sm font-semibold text-info-foreground'
            title={t('home.tree.dropRule')}
        >
            <Droplet className='size-4.5 fill-drop stroke-reveal' aria-hidden />
            <span className='tabular-nums'>{t('player.dropsToday', { count: score.earnedToday })}</span>
        </div>
    );
};
