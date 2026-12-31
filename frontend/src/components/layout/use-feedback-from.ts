import { useRouterState } from '@tanstack/react-router';

/**
 * The `from` the feedback page gets: the current path and search. On the feedback page itself the `from` it already has is kept,
 * so a send or Back still returns the user to the page they came from.
 */
export const useFeedbackFrom = () => {
    const { pathname, searchStr, search } = useRouterState({ select: (state) => state.location });

    if (pathname === '/feedback') return typeof search.from === 'string' ? search.from : undefined;
    return `${pathname}${searchStr}`;
};
