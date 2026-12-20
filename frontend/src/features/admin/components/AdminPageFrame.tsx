import { Link } from '@tanstack/react-router';
import { Fragment } from 'react';
import type { ReactNode } from 'react';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { AccountSettingsNav } from '@/features/account/components/AccountSettingsNav';

type Crumb = {
    label: string;
    /** A crumb with a path is a link; the last crumb of a trail is the page itself and has none. */
    to?: '/' | '/account' | '/account/admin';
};

const ACCOUNT_CRUMBS: Crumb[] = [
    { label: 'Home', to: '/' },
    { label: 'Account settings', to: '/account' },
];

export const OVERVIEW_CRUMBS: Crumb[] = [...ACCOUNT_CRUMBS, { label: 'Administration' }];
export const FEEDBACK_CRUMBS: Crumb[] = [...ACCOUNT_CRUMBS, { label: 'Administration', to: '/account/admin' }, { label: 'Feedback' }];

type AdminPageFrameProps = {
    crumbs: Crumb[];
    children: ReactNode;
};

/** The shell of every admin page: header, breadcrumb, the Administration heading and the settings nav beside `children`. */
export const AdminPageFrame = ({ crumbs, children }: AdminPageFrameProps) => (
    <div className='flex-1'>
        <AppHeader />
        <PageContainer className='flex flex-col gap-6 pt-6 pb-20'>
            <div className='flex flex-col gap-2.5'>
                <Breadcrumb>
                    <BreadcrumbList>
                        {crumbs.map((crumb, index) => (
                            <Fragment key={crumb.label}>
                                <BreadcrumbItem>
                                    {crumb.to ? (
                                        <BreadcrumbLink render={<Link to={crumb.to} />}>{crumb.label}</BreadcrumbLink>
                                    ) : (
                                        <BreadcrumbPage>{crumb.label}</BreadcrumbPage>
                                    )}
                                </BreadcrumbItem>
                                {index < crumbs.length - 1 ? <BreadcrumbSeparator /> : null}
                            </Fragment>
                        ))}
                    </BreadcrumbList>
                </Breadcrumb>
                <h1 className='font-heading text-4xl font-medium tracking-tight'>Administration</h1>
            </div>

            <div className='grid items-start gap-7 md:grid-cols-[232px_minmax(0,1fr)]'>
                <AccountSettingsNav />

                <div className='flex min-w-0 flex-col gap-5'>{children}</div>
            </div>
        </PageContainer>
    </div>
);
