import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { VerifyEmailPage } from '@/features/auth/components/VerifyEmailPage';

const verifyEmailSearchSchema = z.object({
    token: z.string().catch(''),
});

export const Route = createFileRoute('/auth/verify-email')({
    validateSearch: verifyEmailSearchSchema,
    component: VerifyEmailPage,
});
