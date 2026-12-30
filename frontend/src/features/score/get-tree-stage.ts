import { levelForDrops } from '@remindme/contracts/score';

import type { TreeStage } from '@/components/brand/TreeIllustration';

/** Tree stage for a drop total: one stage per level, from `levelForDrops`. */
export const getTreeStage = (totalDrops: number): TreeStage => {
    return levelForDrops(totalDrops) as TreeStage;
};
