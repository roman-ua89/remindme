import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { DropIcon } from '@/components/brand/DropIcon';
import { TreeIllustration } from '@/components/brand/TreeIllustration';
import type { TreeStage } from '@/components/brand/TreeIllustration';
import { WateringCan } from '@/components/brand/WateringCan';
import { Button } from '@/components/ui/button';
import { LibraryStats } from '@/features/home/components/LibraryStats';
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

/**
 * Logged-in Home: the tree for the user's score, its drops and the rule for them, the library stats and the way to the categories.
 * Until the score loads, the tree slot stays empty and the numbers show a dash, so no random or stale values flash in.
 * Below `lg` the CTA moves under the text column, so the text keeps its width at 768px.
 */
export const TreeCard = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: score } = useScore();
    const stage = score ? getTreeStage(score.totalDrops) : undefined;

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
                    <p className='text-[15px] text-muted-foreground'>{t('home.tree.dropRule')}</p>
                </div>
                <LibraryStats />
            </div>

            <Button
                size='lg'
                className='col-start-2 h-14 justify-self-start px-7 text-lg lg:col-start-auto'
                onClick={() => navigate({ to: '/categories' })}
            >
                {t('home.tree.openCategories')}
            </Button>
        </section>
    );
};
