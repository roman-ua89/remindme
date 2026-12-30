import { useNavigate } from '@tanstack/react-router';
import { PlayIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { DropIcon } from '@/components/brand/DropIcon';
import { TreeIllustration } from '@/components/brand/TreeIllustration';
import type { TreeStage } from '@/components/brand/TreeIllustration';
import { WateringCan } from '@/components/brand/WateringCan';
import { Button } from '@/components/ui/button';
import { LibraryStats } from '@/features/home/components/LibraryStats';
import { MemoryBar } from '@/features/home/components/MemoryBar';
import { getTreeStage } from '@/features/score/get-tree-stage';
import { useScore } from '@/features/score/queries/use-score';

type StageKey = 'sprout' | 'seedling' | 'sapling' | 'leaves' | 'blossom' | 'apples';

const STAGE_KEYS: Record<TreeStage, StageKey> = {
    1: 'sprout',
    2: 'seedling',
    3: 'sapling',
    4: 'leaves',
    5: 'blossom',
    6: 'apples',
};

type TreeCardProps = {
    /** Home state B: a card exists, but the Player was never opened. The rule says how the sprout grows, and "Revise my cards" shows up. */
    beforeFirstRecall?: boolean;
    /** Cards the Player would show. Only state B reads it: "Revise my cards" needs at least one. */
    includedEntitiesCount?: number;
};

/**
 * Logged-in Home: the tree, its drops and rule, the library stats (state B) or the memory bar (state C), and the way to the categories.
 * Until the score loads, the tree slot stays empty and the numbers show a dash, so no random or stale values flash in.
 * Before the first recall (`beforeFirstRecall`) the rule changes, and with an included card two buttons stack: "Revise my cards" and, under it, the categories.
 * Below `lg` the buttons move under the text column, so the text keeps its width at 768px.
 */
export const TreeCard = ({ beforeFirstRecall = false, includedEntitiesCount = 0 }: TreeCardProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: score } = useScore();
    const stage = score ? getTreeStage(score.totalDrops) : undefined;
    const canRevise = beforeFirstRecall && includedEntitiesCount >= 1;

    return (
        <section
            aria-labelledby='tree-card-title'
            className='grid grid-cols-[auto_1fr] items-center gap-x-7 gap-y-5 rounded-2xl border border-border bg-card px-7 py-5.5 lg:grid-cols-[auto_1fr_auto]'
        >
            <div className='flex items-end gap-1'>
                {stage ? <TreeIllustration stage={stage} className='size-35' /> : <div aria-hidden='true' className='size-35' />}
                <WateringCan />
            </div>

            <div className='flex min-w-0 flex-col gap-3.5'>
                <div className='flex flex-col gap-1'>
                    <h2 id='tree-card-title' className='font-heading text-[26px] font-medium text-foreground'>
                        {stage ? t('home.tree.titleWithStage', { stage: t(`home.tree.stages.${STAGE_KEYS[stage]}`) }) : t('home.tree.title')}
                    </h2>
                    <p className='flex items-center gap-2 text-[17px] font-semibold text-foreground'>
                        <DropIcon />
                        {score ? t('home.tree.drops', { count: score.totalDrops }) : '—'}
                    </p>
                    <p className='text-[15px] text-muted-foreground'>
                        {beforeFirstRecall ? t('home.tree.firstRecallRule') : t('home.tree.dropRule')}
                    </p>
                </div>
                {beforeFirstRecall ? <LibraryStats /> : <MemoryBar />}
            </div>

            {canRevise ? (
                // Both buttons are as wide as the wider one: the column fits its content, and flex stretches the rest.
                <div className='col-start-2 flex flex-col gap-2.5 justify-self-start lg:col-start-auto'>
                    <Button size='lg' className='h-14 px-7 text-lg' onClick={() => navigate({ to: '/player', search: { scope: 'all' } })}>
                        <PlayIcon aria-hidden='true' fill='currentColor' />
                        {t('home.tree.reviseCards')}
                    </Button>
                    <Button size='lg' variant='positive' className='h-14 px-7 text-lg' onClick={() => navigate({ to: '/categories' })}>
                        {t('home.tree.openCategories')}
                    </Button>
                </div>
            ) : (
                <Button
                    size='lg'
                    className='col-start-2 h-14 justify-self-start px-7 text-lg lg:col-start-auto'
                    onClick={() => navigate({ to: '/categories' })}
                >
                    {t('home.tree.openCategories')}
                </Button>
            )}
        </section>
    );
};
