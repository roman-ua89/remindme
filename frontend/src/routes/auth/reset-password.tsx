import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

import { ResetPasswordPage } from '@/features/auth/components/ResetPasswordPage';

const resetPasswordSearchSchema = z.object({
    token: z.string().catch(''),
});

export const Route = createFileRoute('/auth/reset-password')({
    validateSearch: resetPasswordSearchSchema,
    component: ResetPasswordPage,
});
