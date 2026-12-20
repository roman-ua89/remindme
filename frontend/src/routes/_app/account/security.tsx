import { createFileRoute } from '@tanstack/react-router';

import { PasswordSecurityPage } from '@/features/account/components/PasswordSecurityPage';

export const Route = createFileRoute('/_app/account/security')({
    component: PasswordSecurityPage,
});
