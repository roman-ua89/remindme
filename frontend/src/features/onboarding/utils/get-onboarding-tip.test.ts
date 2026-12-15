import { describe, expect, it } from 'vitest';

import type { LibraryStatsResponse } from '@/features/stats/types';
import type { OnboardingTipFlags } from '@/features/onboarding/utils/get-onboarding-tip';
import { getOnboardingTip } from '@/features/onboarding/utils/get-onboarding-tip';

type StatsInput = {
    entitiesCount: number;
    firstEntityCreated: boolean;
    playerOpened: boolean;
};

function stats({ entitiesCount, firstEntityCreated, playerOpened }: StatsInput): LibraryStatsResponse {
    return { categoriesCount: 1, topicsCount: 1, entitiesCount, firstEntityCreated, playerOpened };
}

const NONE: OnboardingTipFlags = { tip1Dismissed: false, tip2Dismissed: false };
const TIP1_DISMISSED: OnboardingTipFlags = { tip1Dismissed: true, tip2Dismissed: false };
const TIP2_DISMISSED: OnboardingTipFlags = { tip1Dismissed: false, tip2Dismissed: true };
const BOTH_DISMISSED: OnboardingTipFlags = { tip1Dismissed: true, tip2Dismissed: true };

const NEW_USER: StatsInput = { entitiesCount: 0, firstEntityCreated: false, playerOpened: false };

describe('getOnboardingTip', () => {
    it.each([NONE, TIP1_DISMISSED, TIP2_DISMISSED, BOTH_DISMISSED])('returns null before the stats have loaded (flags %o)', (flags) => {
        expect(getOnboardingTip(undefined, flags)).toBeNull();
    });

    it('shows tip 1 before the user has ever created an entity', () => {
        expect(getOnboardingTip(stats(NEW_USER), NONE)).toBe(1);
    });

    it('hides tip 1 once it is dismissed', () => {
        expect(getOnboardingTip(stats(NEW_USER), TIP1_DISMISSED)).toBeNull();
        expect(getOnboardingTip(stats(NEW_USER), BOTH_DISMISSED)).toBeNull();
    });

    it('hides tip 1 when the first entity was created and the library is empty again', () => {
        const emptiedLibrary: StatsInput = { entitiesCount: 0, firstEntityCreated: true, playerOpened: false };

        expect(getOnboardingTip(stats(emptiedLibrary), NONE)).toBeNull();
        expect(getOnboardingTip(stats(emptiedLibrary), TIP1_DISMISSED)).toBeNull();
    });

    it('does not show tip 2 for an empty library, even when tip 2 is not dismissed', () => {
        const emptiedLibrary: StatsInput = { entitiesCount: 0, firstEntityCreated: true, playerOpened: false };

        expect(getOnboardingTip(stats(emptiedLibrary), NONE)).toBeNull();
        expect(getOnboardingTip(stats(emptiedLibrary), TIP2_DISMISSED)).toBeNull();
    });

    it('shows tip 2 when the library has an entity and the Player was never opened', () => {
        const withEntity: StatsInput = { entitiesCount: 1, firstEntityCreated: true, playerOpened: false };

        expect(getOnboardingTip(stats(withEntity), NONE)).toBe(2);
        expect(getOnboardingTip(stats(withEntity), TIP1_DISMISSED)).toBe(2);
    });

    it('hides tip 2 once it is dismissed', () => {
        const withEntity: StatsInput = { entitiesCount: 1, firstEntityCreated: true, playerOpened: false };

        expect(getOnboardingTip(stats(withEntity), TIP2_DISMISSED)).toBeNull();
        expect(getOnboardingTip(stats(withEntity), BOTH_DISMISSED)).toBeNull();
    });

    it('shows no tip when the library has an entity and the Player was opened', () => {
        const opened: StatsInput = { entitiesCount: 3, firstEntityCreated: true, playerOpened: true };

        expect(getOnboardingTip(stats(opened), NONE)).toBeNull();
        expect(getOnboardingTip(stats(opened), TIP1_DISMISSED)).toBeNull();
    });
});
