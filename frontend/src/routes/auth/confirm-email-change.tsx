import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { ConfirmEmailChangePage } from '@/features/account/components/ConfirmEmailChangePage';

const confirmEmailChangeSearchSchema = z.object({
    token: z.string().catch(''),
});

export const Route = createFileRoute('/auth/confirm-email-change')({
    validateSearch: confirmEmailChangeSearchSchema,
    component: ConfirmEmailChangePage,
});
