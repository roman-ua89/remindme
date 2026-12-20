import { format } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { getDateLocale } from '@/i18n/date-locale';

type ActivityMonthNavProps = {
    month: Date;
    canGoPrev: boolean;
    canGoNext: boolean;
    onPrev: () => void;
    onNext: () => void;
};

export const ActivityMonthNav = ({ month, canGoPrev, canGoNext, onPrev, onNext }: ActivityMonthNavProps) => {
    const { t } = useTranslation();

    return (
        <div className='flex items-center gap-2'>
            <Button variant='outline' size='sm' disabled={!canGoPrev} onClick={onPrev}>
                <ChevronLeft />
                {t('activity.month.prev')}
            </Button>
            <span className='min-w-28 text-center text-[13px] font-medium text-muted-foreground tabular-nums'>
                {format(month, 'LLLL yyyy', { locale: getDateLocale() })}
            </span>
            <Button variant='outline' size='sm' disabled={!canGoNext} onClick={onNext}>
                {t('activity.month.next')}
                <ChevronRight />
            </Button>
        </div>
    );
};
