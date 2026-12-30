import { useLocation, useNavigate } from '@tanstack/react-router';
import { PlayIcon, PlayOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { PlayerScope } from '@/features/player/types';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '#/components/ui/tooltip.tsx';

type PlayButtonProps = {
    scope: PlayerScope;
    disabled?: boolean;
    ariaLabel: string;
    className?: string;
    isHighlighted?: boolean;
};

function toPlayerSearch(scope: PlayerScope) {
    switch (scope.type) {
        case 'category':
            return { categoryId: scope.categoryId };
        case 'topic':
            return { topicId: scope.topicId };
        case 'entity':
            return { entityId: scope.entityId };
        case 'all':
            return { scope: 'all' as const };
    }
}

export const PlayButton = ({ scope, disabled = false, ariaLabel, className, isHighlighted = false }: PlayButtonProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const returnTo = useLocation({ select: (location) => location.href });

    return (
        <Tooltip>
            <TooltipTrigger render={<span className={cn('inline-flex', isHighlighted && 'rounded-full onboarding-ring onboarding-ring-tight')} />}>
                <Button
                    variant='ghost'
                    size='icon'
                    aria-label={ariaLabel}
                    disabled={disabled}
                    className={className}
                    onClick={() => {
                        navigate({ to: '/player', search: { ...toPlayerSearch(scope), returnTo } });
                    }}
                >
                    {disabled ? <PlayOff className='text-destructive' /> : <PlayIcon className='text-positive' />}
                </Button>
            </TooltipTrigger>
            <TooltipContent>
                <p>{disabled ? t('player.playButton.noCards') : ariaLabel}</p>
            </TooltipContent>
        </Tooltip>
    );
};
