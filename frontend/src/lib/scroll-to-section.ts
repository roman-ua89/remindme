/**
 * Scrolls the element with this id into view: smooth, or at once for a user who prefers reduced motion.
 * Returns false when the page has no such element, so the caller can navigate to it instead.
 */
export const scrollToSection = (id: string): boolean => {
    const element = document.getElementById(id);
    if (!element) return false;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
    return true;
};
