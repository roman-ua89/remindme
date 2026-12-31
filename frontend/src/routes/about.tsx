import { createFileRoute } from '@tanstack/react-router';

import { AboutPage } from '@/features/about/components/AboutPage';

/** Public About page for guests and signed-in users. No search params. */
export const Route = createFileRoute('/about')({
    component: AboutPage,
});
