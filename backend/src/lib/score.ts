import { levelForDrops, type ScoreResponse } from '@remindme/contracts/score';

/**
 * Score from the user's recalled cards. Pure: the caller sums `recalledCount` over all days (`totalDrops`) and reads
 * today's row (`earnedToday`). Nothing is subtracted, so a total never goes down.
 */
export function computeScore(totalDrops: number, earnedToday: number): ScoreResponse {
    const level = levelForDrops(totalDrops);

    return {
        totalDrops,
        level,
        treeStage: level,
        sunGradation: Math.ceil(level / 2),
        earnedToday,
    };
}
