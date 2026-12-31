import { ArrowRight, PlayIcon } from 'lucide-react';
import { Trans, useTranslation } from 'react-i18next';

import { PlayGlyph } from '@/features/how-it-works/components/PlayGlyph';
import { cn } from '@/lib/utils';

type Level = 'home' | 'category' | 'topic' | 'card';

/**
 * Margins of every node in the tree, from the Home area's left edge: a category starts 40px in, a topic or a card 28px
 * inside its parent. Each one also ends 14px before its parent's right edge. A node without a coloured area uses these too.
 */
const NODE_CLASS_NAMES: Record<Level, string> = {
    home: '',
    category: 'ml-10 mr-3.5',
    topic: 'ml-7 mr-3.5',
    card: 'ml-7 mr-3.5',
};

/** The coloured areas: Home, a category, a topic and a card. The border is 1.5px and drawn inside. */
const AREA_CLASS_NAMES: Record<Level, string> = {
    home: 'rounded-lg bg-how-area-home inset-ring-[1.5px] inset-ring-how-area-home-border',
    category: 'rounded-lg bg-how-area-category inset-ring-[1.5px] inset-ring-how-area-category-border',
    topic: 'rounded-lg bg-how-area-topic inset-ring-[1.5px] inset-ring-how-area-topic-border',
    card: 'rounded-lg bg-how-area-card inset-ring-[1.5px] inset-ring-how-area-card-border',
};

/** Left padding of a row: the Home name sits 40px in, the others 16px inside their area. */
const ROW_PADDING_CLASS_NAMES: Record<Level, string> = {
    home: 'pl-10',
    category: 'pl-4',
    topic: 'pl-4',
    card: 'pl-4',
};

/**
 * The name cell of a labelled row is as wide as needed to start the scope label at 62% of the Home area, so every label
 * starts in one column. `cqw` is taken from the Home area, the `@container` that the rows sit in.
 */
const NAME_WIDTH_CLASS_NAMES: Record<Level, string> = {
    home: 'w-[calc(62cqw_-_40px)]',
    category: 'w-[calc(62cqw_-_56px)]',
    topic: 'w-[calc(62cqw_-_84px)]',
    card: 'w-[calc(62cqw_-_112px)]',
};

const NAME_CLASS_NAMES: Record<Level, string> = {
    home: 'text-sm font-semibold text-success-foreground',
    category: 'font-heading text-[17px] text-foreground',
    topic: 'text-sm font-semibold text-about-prose',
    card: 'text-sm text-foreground',
};

const MARKER_CLASS_NAMES: Record<Exclude<Level, 'home'>, string> = {
    category: 'bg-primary-soft',
    topic: 'bg-block-code-soft',
    card: 'bg-muted',
};

const LABEL_CLASS_NAMES: Record<Level, { badge: string; text: string }> = {
    home: { badge: 'bg-block-list text-primary-foreground', text: 'text-success-foreground' },
    category: { badge: 'bg-reveal text-reveal-foreground', text: 'text-reveal' },
    topic: { badge: 'bg-block-code text-primary-foreground', text: 'text-block-code' },
    card: { badge: 'bg-primary text-primary-foreground', text: 'text-primary-hover' },
};

type ScopeLabel = { label: string; text: string };

type ScopeRowProps = {
    level: Level;
    name: string;
    /** Only the four coloured areas have a scope label. */
    scope?: ScopeLabel;
    /** A card left out of revision: its name is crossed out and a dashed chip says why. */
    excluded?: boolean;
};

const ScopeRow = ({ level, name, scope, excluded = false }: ScopeRowProps) => {
    const { t } = useTranslation();

    return (
        <div className={cn('flex min-h-[38px] items-center', ROW_PADDING_CLASS_NAMES[level])}>
            <div className={cn('flex min-w-0 items-center gap-2.5', scope ? cn('flex-none', NAME_WIDTH_CLASS_NAMES[level]) : '')}>
                {level === 'home' ? null : <span aria-hidden='true' className={cn('size-5 flex-none rounded-[6px]', MARKER_CLASS_NAMES[level])} />}
                <span className={cn(excluded ? 'text-sm whitespace-nowrap text-muted-foreground line-through' : NAME_CLASS_NAMES[level])}>
                    {name}
                </span>
                {excluded ? (
                    <span className='rounded-full border border-dashed border-input px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-muted-foreground'>
                        {t('howItWorks.scope.excluded')}
                    </span>
                ) : null}
            </div>
            {scope ? (
                <div className='flex min-w-0 flex-1 items-center gap-2 py-1 pr-4 text-sm'>
                    <span
                        aria-hidden='true'
                        className={cn('inline-flex size-6 flex-none items-center justify-center rounded-full', LABEL_CLASS_NAMES[level].badge)}
                    >
                        <PlayIcon className='size-2.5' fill='currentColor' />
                    </span>
                    <div className='flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1'>
                        <span className={cn('font-semibold whitespace-nowrap', LABEL_CLASS_NAMES[level].text)}>{scope.label}</span>
                        <span className='flex min-w-0 items-center gap-2'>
                            <ArrowRight aria-hidden='true' className='size-3.5 flex-none text-about-prose' />
                            <span className='text-[13px] text-about-prose'>{scope.text}</span>
                        </span>
                    </div>
                </div>
            ) : null}
        </div>
    );
};

/**
 * What one ▶ sends to Revision: nested lists, where each area is the list item that holds its own row and its children.
 * The Home area is the first item; each scope label starts in the same column.
 */
export const ScopePicture = () => {
    const { t } = useTranslation();

    return (
        <div>
            <ul className='flex flex-col'>
                <li className={cn('@container', NODE_CLASS_NAMES.home, AREA_CLASS_NAMES.home)}>
                    <ScopeRow
                        level='home'
                        name={t('howItWorks.scope.home')}
                        scope={{ label: t('home.tree.reviseCards'), text: t('howItWorks.scope.all') }}
                    />
                    <ul className='mt-2 flex flex-col gap-2'>
                        <li className={cn(NODE_CLASS_NAMES.category, AREA_CLASS_NAMES.category)}>
                            <ScopeRow
                                level='category'
                                name={t('howItWorks.names.history')}
                                scope={{ label: t('howItWorks.scope.category.label'), text: t('howItWorks.scope.category.text') }}
                            />
                            <ul className='mt-2 flex flex-col gap-2'>
                                <li className={cn(NODE_CLASS_NAMES.topic, AREA_CLASS_NAMES.topic)}>
                                    <ScopeRow
                                        level='topic'
                                        name={t('howItWorks.names.independence')}
                                        scope={{ label: t('howItWorks.scope.topic.label'), text: t('howItWorks.scope.topic.text') }}
                                    />
                                    <ul className='mt-2 flex flex-col gap-2'>
                                        <li className={cn(NODE_CLASS_NAMES.card, AREA_CLASS_NAMES.card)}>
                                            <ScopeRow
                                                level='card'
                                                name={t('howItWorks.names.act')}
                                                scope={{ label: t('howItWorks.scope.card.label'), text: t('howItWorks.scope.card.text') }}
                                            />
                                        </li>
                                        <li className={NODE_CLASS_NAMES.card}>
                                            <ScopeRow level='card' name={t('howItWorks.names.sovereignty')} />
                                        </li>
                                        <li className={NODE_CLASS_NAMES.card}>
                                            <ScopeRow level='card' name={t('howItWorks.names.constitution')} excluded />
                                        </li>
                                    </ul>
                                </li>
                                <li className={NODE_CLASS_NAMES.topic}>
                                    <ScopeRow level='topic' name={t('howItWorks.names.kyivanRus')} />
                                    <ul className='mt-2 flex flex-col gap-2'>
                                        <li className={NODE_CLASS_NAMES.card}>
                                            <ScopeRow level='card' name={t('howItWorks.names.baptism')} />
                                        </li>
                                    </ul>
                                </li>
                            </ul>
                        </li>
                        <li className={NODE_CLASS_NAMES.category}>
                            <ScopeRow level='category' name={t('howItWorks.names.biology')} />
                            <ul className='mt-2 flex flex-col gap-2'>
                                <li className={NODE_CLASS_NAMES.topic}>
                                    <ScopeRow level='topic' name={t('howItWorks.names.plants')} />
                                    <ul className='mt-2 flex flex-col gap-2'>
                                        <li className={NODE_CLASS_NAMES.card}>
                                            <ScopeRow level='card' name={t('howItWorks.names.photosynthesis')} />
                                        </li>
                                    </ul>
                                </li>
                            </ul>
                        </li>
                    </ul>
                </li>
            </ul>
            <p className='mt-3.5 text-sm text-muted-foreground'>
                <Trans i18nKey='howItWorks.scope.note' components={{ play: <PlayGlyph /> }} />
            </p>
        </div>
    );
};
