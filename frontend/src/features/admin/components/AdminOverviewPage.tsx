import { AdminPageFrame, OVERVIEW_CRUMBS } from '@/features/admin/components/AdminPageFrame';
import { AdminOverviewCard } from '@/features/admin/components/AdminOverviewCard';

export const AdminOverviewPage = () => (
    <AdminPageFrame crumbs={OVERVIEW_CRUMBS}>
        <AdminOverviewCard />
    </AdminPageFrame>
);
