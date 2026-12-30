import { useTranslation } from 'react-i18next';

import type { MemoryState } from '@/features/entities/types';
import { useLibraryStats } from '@/features/stats/queries/use-library-stats';
import { cn } from '@/lib/utils';

/** The order of the segments and of the legend: Memorized, Learning, New. */
const STATES: MemoryState[] = ['memorized', 'learning', 'new'];

const STATE_CLASS: Record<MemoryState, string> = {
    memorized: 'bg-memory-memorized',
    learning: 'bg-memory-learning',
    new: 'bg-memory-new',
};

/**
 * Logged-in Home, state C: the user's included cards by memory state, as one bar with a legend under it.
 * The segments are widths by count; the legend carries the same numbers as text, so the bar is hidden from assistive tech.
 * While the stats load or fail, the track stays empty and the legend shows dashes.
 */
export const MemoryBar = () => {
    const { t } = useTranslation();
    const { data } = useLibraryStats();

    // `undefined` while loading or on error: no segments, and the legend shows dashes.
    const memory = data?.memory;

    return (
        <div className='flex flex-col gap-2 border-t border-chart-grid pt-3'>
            <div aria-hidden='true' className='flex h-2.5 gap-0.5 rounded-full bg-muted'>
                {memory
                    ? STATES.filter((state) => memory[state] > 0).map((state) => (
                          <span
                              key={state}
                              data-memory-state={state}
                              className={cn('rounded-full', STATE_CLASS[state])}
                              style={{ flexGrow: memory[state], flexBasis: 0 }}
                          />
                      ))
                    : null}
            </div>

            <ul aria-label={t('memory.label')} className='flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground'>
                {STATES.map((state) => (
                    <li key={state} className='flex items-center gap-1.5'>
                        <span aria-hidden='true' className={cn('size-2.5 rounded-xs', STATE_CLASS[state])} />
                        <span className='tabular-nums'>
                            {t(`memory.legend.${state}`)} {memory?.[state] ?? '—'}
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
};
