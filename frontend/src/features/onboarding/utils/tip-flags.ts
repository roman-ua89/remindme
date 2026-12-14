import type { OnboardingTip } from '@/features/onboarding/utils/get-onboarding-tip';

/**
 * The "Got it" flags of Tip 1 and Tip 2, per user, for this browser tab (sessionStorage).
 * Read with `useSyncExternalStore(subscribe, …)`, so every mounted tip updates together.
 */

const listeners = new Set<() => void>();

/** Storage keys dismissed in this page load. Keeps "Got it" working when sessionStorage is blocked, until reload. */
const dismissedInMemory = new Set<string>();

function storageKey(tip: OnboardingTip, userId: string): string {
    return `remindme:tip${tip}-dismissed:${userId}`;
}

export function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function notify(): void {
    listeners.forEach((listener) => listener());
}

export function isTipDismissed(tip: OnboardingTip, userId: string | undefined): boolean {
    if (!userId) return false;

    const key = storageKey(tip, userId);
    if (dismissedInMemory.has(key)) return true;

    try {
        return window.sessionStorage.getItem(key) === 'true';
    } catch {
        return false;
    }
}

export function dismissTip(tip: OnboardingTip, userId: string): void {
    const key = storageKey(tip, userId);
    dismissedInMemory.add(key);

    try {
        window.sessionStorage.setItem(key, 'true');
    } catch {
        // Storage is blocked or full: the in-memory copy still hides the tip until the page reloads.
    }

    notify();
}
