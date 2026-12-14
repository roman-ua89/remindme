import { describe, expect, it } from 'vitest';

import type { LibraryStatsResponse } from '@/features/stats/types';
import type { OnboardingTipFlags } from '@/features/onboarding/utils/get-onboarding-tip';
import { getOnboardingTip } from '@/features/onboarding/utils/get-onboarding-tip';

function stats(entitiesCount: number, playerOpened: boolean): LibraryStatsResponse {
    return { categoriesCount: 1, topicsCount: 1, entitiesCount, playerOpened };
}

const NONE: OnboardingTipFlags = { tip1Dismissed: false, tip2Dismissed: false };
const TIP1_DISMISSED: OnboardingTipFlags = { tip1Dismissed: true, tip2Dismissed: false };
const TIP2_DISMISSED: OnboardingTipFlags = { tip1Dismissed: false, tip2Dismissed: true };
const BOTH_DISMISSED: OnboardingTipFlags = { tip1Dismissed: true, tip2Dismissed: true };

describe('getOnboardingTip', () => {
    it.each([NONE, TIP1_DISMISSED, TIP2_DISMISSED, BOTH_DISMISSED])('returns null before the stats have loaded (flags %o)', (flags) => {
        expect(getOnboardingTip(undefined, flags)).toBeNull();
    });

    it('shows tip 1 when the library is empty', () => {
        expect(getOnboardingTip(stats(0, false), NONE)).toBe(1);
    });

    it('hides tip 1 once it is dismissed', () => {
        expect(getOnboardingTip(stats(0, false), TIP1_DISMISSED)).toBeNull();
        expect(getOnboardingTip(stats(0, false), BOTH_DISMISSED)).toBeNull();
    });

    it('does not show tip 2 for an empty library, even when tip 2 is not dismissed', () => {
        expect(getOnboardingTip(stats(0, false), TIP2_DISMISSED)).toBe(1);
    });

    it('shows tip 1 again when the library is empty after the Player was opened', () => {
        expect(getOnboardingTip(stats(0, true), NONE)).toBe(1);
    });

    it('shows tip 2 when the library has an entity and the Player was never opened', () => {
        expect(getOnboardingTip(stats(1, false), NONE)).toBe(2);
        expect(getOnboardingTip(stats(5, false), TIP1_DISMISSED)).toBe(2);
    });

    it('hides tip 2 once it is dismissed', () => {
        expect(getOnboardingTip(stats(1, false), TIP2_DISMISSED)).toBeNull();
        expect(getOnboardingTip(stats(1, false), BOTH_DISMISSED)).toBeNull();
    });

    it('shows no tip when the library has an entity and the Player was opened', () => {
        expect(getOnboardingTip(stats(1, true), NONE)).toBeNull();
        expect(getOnboardingTip(stats(3, true), TIP1_DISMISSED)).toBeNull();
    });
});
