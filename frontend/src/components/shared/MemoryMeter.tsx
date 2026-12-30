import type { MemoryCounts } from '@remindme/contracts/entities';
import { useTranslation } from 'react-i18next';

type MemoryMeterProps = {
    /** Included cards per memory state; hidden cards are left out by the server */
    counts: MemoryCounts;
};

/** Share of memorized cards in a topic or a category: a 96×6px bar and "12 of 18 memorized". Renders nothing when there are no cards. */
export const MemoryMeter = ({ counts }: MemoryMeterProps) => {
    const { t } = useTranslation();
    const total = counts.new + counts.learning + counts.memorized;

    if (total === 0) {
        return null;
    }

    const percent = (counts.memorized / total) * 100;

    return (
        <span className='flex shrink-0 items-center gap-2.5'>
            <span aria-hidden='true' className='block h-1.5 w-24 overflow-hidden rounded-full bg-muted'>
                <span className='block h-full rounded-full bg-positive-checked' style={{ width: `${percent}%` }} />
            </span>
            <span className='text-sm tabular-nums text-muted-foreground'>{t('memory.meter', { memorized: counts.memorized, total })}</span>
        </span>
    );
};
