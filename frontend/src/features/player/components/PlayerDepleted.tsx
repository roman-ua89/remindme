import { InboxIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

type PlayerDepletedProps = {
    onHome: () => void;
};

export const PlayerDepleted = ({ onHome }: PlayerDepletedProps) => {
    const { t } = useTranslation();

    return (
        <Empty className='rounded-2xl border bg-card py-16'>
            <EmptyHeader>
                <EmptyMedia variant='icon' className='size-12 rounded-[10px] bg-primary-soft text-primary'>
                    <InboxIcon />
                </EmptyMedia>
                <EmptyTitle className='text-2xl'>{t('player.depleted.title')}</EmptyTitle>
                <EmptyDescription>{t('player.depleted.description')}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
                <Button type='button' size='lg' onClick={onHome}>
                    {t('player.goHome')}
                </Button>
            </EmptyContent>
        </Empty>
    );
};
