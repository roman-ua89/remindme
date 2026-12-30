import { describe, expect, it } from 'vitest';
import { computeScore } from './score.js';

describe('computeScore', () => {
    it('starts at level 1 with 0 drops when there is no history', () => {
        expect(computeScore(0, 0)).toEqual({
            totalDrops: 0,
            level: 1,
            treeStage: 1,
            sunGradation: 1,
            earnedToday: 0,
        });
    });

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
        [1000, 6],
    ])('%i drops is level %i, and the tree stage equals the level', (totalDrops, level) => {
        expect(computeScore(totalDrops, 0)).toMatchObject({ totalDrops, level, treeStage: level });
    });

    it.each([
        [0, 1],
        [1, 1],
        [10, 2],
        [30, 2],
        [70, 3],
        [150, 3],
        [1000, 3],
    ])('%i drops gives sun gradation %i', (totalDrops, sunGradation) => {
        expect(computeScore(totalDrops, 0)).toMatchObject({ sunGradation });
    });

    it('passes the cards recalled today through as earnedToday, with no maximum', () => {
        expect(computeScore(12, 3)).toEqual({
            totalDrops: 12,
            level: 3,
            treeStage: 3,
            sunGradation: 2,
            earnedToday: 3,
        });
        expect(computeScore(50, 40)).toMatchObject({ totalDrops: 50, earnedToday: 40 });
    });
});
