import { Link } from '@tanstack/react-router';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { AccountSettingsNav } from '@/features/account/components/AccountSettingsNav';
import { AdminOverviewCard } from '@/features/admin/components/AdminOverviewCard';

export const AdminOverviewPage = () => (
    <div className='min-h-screen'>
        <AppHeader />
        <PageContainer className='flex flex-col gap-6 pt-6 pb-20'>
            <div className='flex flex-col gap-2.5'>
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem>
                            <BreadcrumbLink render={<Link to='/' />}>Home</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbLink render={<Link to='/account' />}>Account settings</BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage>Administration</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
                <h1 className='font-heading text-4xl font-medium tracking-tight'>Administration</h1>
            </div>

            <div className='grid items-start gap-7 md:grid-cols-[232px_minmax(0,1fr)]'>
                <AccountSettingsNav />

                <div className='flex min-w-0 flex-col gap-5'>
                    <AdminOverviewCard />
                </div>
            </div>
        </PageContainer>
    </div>
);
