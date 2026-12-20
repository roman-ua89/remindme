import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppHeader } from '@/components/layout/AppHeader';
import { PageContainer } from '@/components/layout/PageContainer';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { AccountSettingsNav } from '@/features/account/components/AccountSettingsNav';
import { ChangeEmailCard } from '@/features/account/components/ChangeEmailCard';
import { DeleteAccountCard } from '@/features/account/components/DeleteAccountCard';
import { PasswordSecurityCard } from '@/features/account/components/PasswordSecurityCard';
import { ProfileCard } from '@/features/account/components/ProfileCard';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';

export const AccountSettingsPage = () => {
    const { t } = useTranslation();
    const { data: user } = useCurrentUser();
    const [isEmailFormOpen, setIsEmailFormOpen] = useState(false);

    if (!user) return null;

    // A pending request keeps the card open, so its banner and links stay reachable after a reload.
    const isEmailFormVisible = isEmailFormOpen || user.pendingEmail !== null;

    return (
        <div className='min-h-screen'>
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

                    <div className='flex min-w-0 flex-col gap-5'>
                        <ProfileCard user={user} isEmailFormVisible={isEmailFormVisible} onChangeEmail={() => setIsEmailFormOpen(true)} />
                        {isEmailFormVisible ? (
                            <ChangeEmailCard user={user} focusNewEmail={isEmailFormOpen} onClose={() => setIsEmailFormOpen(false)} />
                        ) : null}
                        <PasswordSecurityCard user={user} />
                        <DeleteAccountCard user={user} />
                    </div>
                </div>
            </PageContainer>
        </div>
    );
};
