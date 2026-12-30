import { describe, expect, it } from 'vitest';

import { getTreeStage } from '@/features/score/get-tree-stage';

describe('getTreeStage', () => {
    it.each([
        [0, 1],
        [1, 2],
        [9, 2],
        [10, 3],
        [29, 3],
        [30, 4],
        [69, 4],
        [70, 5],
        [149, 5],
        [150, 6],
    ])('maps %i drops to stage %i', (totalDrops, expectedStage) => {
        expect(getTreeStage(totalDrops)).toBe(expectedStage);
    });

    it('stays at stage 6 above 150 drops', () => {
        expect(getTreeStage(151)).toBe(6);
        expect(getTreeStage(1000)).toBe(6);
    });
});
