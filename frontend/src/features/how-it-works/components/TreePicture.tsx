import { useTranslation } from 'react-i18next';

import { DropIcon } from '@/components/brand/DropIcon';
import { TreeIllustration } from '@/components/brand/TreeIllustration';
import type { TreeStage } from '@/components/brand/TreeIllustration';
import { LEVEL_DROPS } from '@remindme/contracts/score';

/** The six stages, from the sprout to the apples, with the key of each name under `home.tree.stages`. */
const STAGES: { stage: TreeStage; key: 'sprout' | 'seedling' | 'sapling' | 'leaves' | 'blossom' | 'apples' }[] = [
    { stage: 1, key: 'sprout' },
    { stage: 2, key: 'seedling' },
    { stage: 3, key: 'sapling' },
    { stage: 4, key: 'leaves' },
    { stage: 5, key: 'blossom' },
    { stage: 6, key: 'apples' },
];

/** The tree in six columns, each with its name and the drops that open it, then three facts about the tree. */
export const TreePicture = () => {
    const { t } = useTranslation();

    return (
        <div>
            <ol className='grid grid-cols-6 items-end gap-2'>
                {STAGES.map(({ stage, key }, index) => (
                    <li key={key} className='flex flex-col items-center gap-1.5 text-center'>
                        {/* The drawing is decorative: its name is written under it. */}
                        <div aria-hidden='true' className='flex w-full justify-center'>
                            <TreeIllustration stage={stage} className='h-auto w-full max-w-[110px]' />
                        </div>
                        <span className='text-sm font-semibold text-foreground'>{t(`home.tree.stages.${key}`)}</span>
                        <span className='inline-flex items-center text-[13px] text-muted-foreground'>
                            <span aria-hidden='true' className='inline-flex items-center gap-1'>
                                <DropIcon className='size-3.5' />
                                {LEVEL_DROPS[index]}
                            </span>
                            <span className='sr-only'>{t('home.tree.drops', { count: LEVEL_DROPS[index] })}</span>
                        </span>
                    </li>
                ))}
            </ol>
            <div className='mt-5.5 grid gap-3 sm:grid-cols-3'>
                <div className='flex flex-col gap-1 rounded-[14px] bg-info p-4'>
                    <span className='text-[15px] font-semibold text-info-foreground'>{t('howItWorks.tree.facts.drop.title')}</span>
                    <span className='text-[13px] text-muted-foreground'>{t('howItWorks.tree.facts.drop.text')}</span>
                </div>
                <div className='flex flex-col gap-1 rounded-[14px] bg-muted p-4'>
                    <span className='text-[15px] font-semibold text-foreground'>{t('howItWorks.tree.facts.once.title')}</span>
                    <span className='text-[13px] text-muted-foreground'>{t('howItWorks.tree.facts.once.text')}</span>
                </div>
                <div className='flex flex-col gap-1 rounded-[14px] bg-success p-4'>
                    <span className='text-[15px] font-semibold text-success-foreground'>{t('howItWorks.tree.facts.keeps.title')}</span>
                    <span className='text-[13px] text-muted-foreground'>{t('howItWorks.tree.facts.keeps.text')}</span>
                </div>
            </div>
        </div>
    );
};
