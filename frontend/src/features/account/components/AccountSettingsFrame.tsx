import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { AccountSettingsNav } from '@/features/account/components/AccountSettingsNav';

type AccountSettingsFrameProps = {
    children: ReactNode;
};

/** The shell of every Account settings page: header, breadcrumb, title and the settings nav beside the one section in `children`. */
export const AccountSettingsFrame = ({ children }: AccountSettingsFrameProps) => {
    const { t } = useTranslation();

    return (
        <div className='flex-1'>
            <AppHeader />
            <PageContainer className='flex flex-col gap-6 pt-6 pb-20'>
                <div className='flex flex-col gap-2.5'>
                    <Breadcrumb>
                        <BreadcrumbList>
                            <BreadcrumbItem>
                                <BreadcrumbLink render={<Link to='/' />}>{t('account.breadcrumb.home')}</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>{t('account.title')}</BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>
                    <h1 className='font-heading text-4xl font-medium tracking-tight'>{t('account.title')}</h1>
                </div>

                <div className='grid items-start gap-7 md:grid-cols-[232px_minmax(0,1fr)]'>
                    <AccountSettingsNav />

                    <div className='flex min-w-0 flex-col gap-5'>{children}</div>
                </div>
            </PageContainer>
        </div>
    );
};
