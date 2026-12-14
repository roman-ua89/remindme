const FOCUSABLE_SELECTOR = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * The first focusable element after `anchor` in document order.
 * Skips the anchor's own descendants, disabled controls, elements outside the tab order and elements that are not rendered.
 */
export function findNextFocusable(anchor: HTMLElement | null): HTMLElement | null {
    if (!anchor) return null;

    const candidates = Array.from(anchor.ownerDocument.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    for (const candidate of candidates) {
        if (anchor.contains(candidate)) continue;
        if (!(anchor.compareDocumentPosition(candidate) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        if (candidate.matches(':disabled') || candidate.tabIndex < 0) continue;
        if (candidate.getClientRects().length === 0) continue;
        if (window.getComputedStyle(candidate).visibility === 'hidden') continue;

        return candidate;
    }

    return null;
}
