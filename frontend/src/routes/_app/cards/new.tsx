import { createFileRoute } from '@tanstack/react-router';

import { FirstEntityPage } from '@/features/entities/components/FirstEntityPage';

export const Route = createFileRoute('/_app/cards/new')({
    component: FirstEntityPage,
});
