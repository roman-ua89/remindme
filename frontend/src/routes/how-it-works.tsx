import { createFileRoute } from '@tanstack/react-router';

import { HowItWorksPage } from '@/features/how-it-works/components/HowItWorksPage';

/** Public How it works page for guests and signed-in users. No search params. */
export const Route = createFileRoute('/how-it-works')({
    component: HowItWorksPage,
});
