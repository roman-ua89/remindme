import { PlayIcon } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { MemoryChip } from '@/features/entities/components/MemoryChip';
import type { MemoryState } from '@/features/entities/types';
import { FactChip } from '@/features/how-it-works/components/FactChip';
import { PlayGlyph } from '@/features/how-it-works/components/PlayGlyph';
import { cn } from '@/lib/utils';

type NameKey = 'photosynthesis' | 'baptism' | 'act' | 'sovereignty' | 'arrayMap' | 'konotop';

type Place = { name: NameKey; state: MemoryState; step: number };

type Group = {
    key: 'new' | 'forgotten' | 'due' | 'moreNew' | 'nearest';
    /** The fixed height from `lg` up; below `lg` the group grows with its content. */
    heightClassName: string;
    places: Place[];
};

/** The five groups from the top of the board to the bottom, with the cards each one holds. */
const GROUPS: Group[] = [
    { key: 'new', heightClassName: 'lg:h-[66px]', places: [{ name: 'photosynthesis', state: 'new', step: 0 }] },
    { key: 'forgotten', heightClassName: 'lg:h-[66px]', places: [{ name: 'baptism', state: 'learning', step: 0 }] },
    {
        key: 'due',
        heightClassName: 'lg:h-[118px]',
        places: [
            { name: 'act', state: 'learning', step: 1 },
            { name: 'sovereignty', state: 'memorized', step: 0 },
        ],
    },
    { key: 'moreNew', heightClassName: 'lg:h-[66px]', places: [{ name: 'arrayMap', state: 'new', step: 0 }] },
    { key: 'nearest', heightClassName: 'lg:h-[66px]', places: [{ name: 'konotop', state: 'learning', step: 2 }] },
];

/** The next pack: one card from each of the three places that the curves lead to. */
const SLOTS: Place[] = [
    { name: 'photosynthesis', state: 'new', step: 0 },
    { name: 'baptism', state: 'learning', step: 0 },
    { name: 'act', state: 'learning', step: 1 },
];

/**
 * How the next three cards are picked. From `lg` up the groups, the curves and the pack sit in three columns, and the
 * curves join each group to its place in the pack. Below `lg` the curves are hidden and the pack goes under the groups.
 */
export const PackPicture = () => {
    const { t } = useTranslation();

    return (
        <div className='flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_80px_232px] lg:items-start lg:gap-0'>
            <ul className='flex flex-col gap-2.5'>
                {GROUPS.map((group) => (
                    <li
                        key={group.key}
                        className={cn('flex items-center gap-3.5 rounded-lg border border-border bg-white px-3 py-[9px]', group.heightClassName)}
                    >
                        <div className='flex w-[150px] flex-none flex-col gap-0.5'>
                            <span className='text-sm font-semibold whitespace-nowrap text-foreground'>
                                {t(`howItWorks.pack.groups.${group.key}.title`)}
                            </span>
                            <span className='text-[11px] leading-[1.35] text-balance text-muted-foreground'>
                                {t(`howItWorks.pack.groups.${group.key}.text`)}
                            </span>
                        </div>
                        <ul className='flex min-w-0 flex-1 flex-col gap-1.5'>
                            {group.places.map((place) => (
                                <li
                                    key={place.name}
                                    className='flex h-[46px] items-center justify-between gap-2.5 rounded-md border border-border bg-card pr-1.5 pl-3'
                                >
                                    <div className='flex min-w-0 flex-col'>
                                        <span className='truncate text-[13px] font-semibold text-foreground'>
                                            {t(`howItWorks.names.${place.name}`)}
                                        </span>
                                        <span className='text-[11px] leading-[1.35] text-muted-foreground'>
                                            {t(`howItWorks.pack.meta.${place.name}`)}
                                        </span>
                                    </div>
                                    <div className='flex flex-none items-center gap-1.5'>
                                        <MemoryChip state={place.state} step={place.step} />
                                        <span
                                            aria-hidden='true'
                                            className='flex size-[30px] flex-none items-center justify-center rounded-full bg-primary-soft text-primary-hover'
                                        >
                                            <PlayIcon className='size-3' fill='currentColor' />
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </li>
                ))}
            </ul>

            <svg viewBox='0 0 80 422' aria-hidden='true' className='hidden h-[422px] w-20 lg:block'>
                <path d='M0 33 C50 33 40 150 80 150' fill='none' strokeWidth='2.5' className='stroke-how-arrow' />
                <path d='M0 109 C50 109 40 218 80 218' fill='none' strokeWidth='2.5' className='stroke-reveal' />
                <path d='M0 211 C50 211 40 286 80 286' fill='none' strokeWidth='2.5' className='stroke-reveal' />
                <path d='M0 313 C50 313 40 296 80 296' fill='none' strokeWidth='1.5' strokeDasharray='4 4' className='stroke-input' />
                <path d='M0 389 C50 389 40 300 80 300' fill='none' strokeWidth='1.5' strokeDasharray='4 4' className='stroke-input' />
            </svg>

            <div className='flex flex-col gap-2.5 rounded-[18px] border-2 border-primary bg-card p-4 lg:relative lg:-top-2 lg:self-center'>
                <span className='text-[13px] font-semibold tracking-[0.08em] text-primary uppercase'>{t('howItWorks.pack.next')}</span>
                <ol className='grid grid-cols-3 gap-2.5 lg:flex lg:flex-col'>
                    {SLOTS.map((place, index) => (
                        <li
                            key={place.name}
                            className='flex h-[58px] flex-col justify-center gap-1 rounded-md border border-border bg-white pr-2.5 pl-3'
                        >
                            <span className='flex items-center justify-between gap-1.5'>
                                <span className='text-[11px] whitespace-nowrap text-muted-foreground'>
                                    {t('howItWorks.pack.slot', { number: index + 1 })}
                                </span>
                                <MemoryChip state={place.state} step={place.step} />
                            </span>
                            <span className='truncate text-[13px] font-semibold text-foreground'>{t(`howItWorks.names.${place.name}`)}</span>
                        </li>
                    ))}
                </ol>
            </div>

            <div className='flex flex-wrap gap-2.5 lg:col-span-3 lg:mt-4.5'>
                <FactChip tone='strong'>{t('howItWorks.pack.facts.states')}</FactChip>
                <FactChip tone='muted'>{t('howItWorks.pack.facts.order')}</FactChip>
                <FactChip tone='muted'>
                    <Trans i18nKey='howItWorks.pack.facts.single' components={{ play: <PlayGlyph /> }} />
                </FactChip>
                <FactChip tone='muted'>{t('howItWorks.pack.facts.noNew')}</FactChip>
            </div>
        </div>
    );
};
