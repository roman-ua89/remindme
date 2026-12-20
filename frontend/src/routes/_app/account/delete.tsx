import { createFileRoute } from '@tanstack/react-router';

import { DeleteAccountPage } from '@/features/account/components/DeleteAccountPage';

export const Route = createFileRoute('/_app/account/delete')({
    component: DeleteAccountPage,
});
