import { useState } from 'react';
import { Link, useNavigate, useRouterState } from '@tanstack/react-router';
import { ChevronDownIcon, Folder, LogOut, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { PageContainer } from '@/components/layout/PageContainer';
import { SproutLogo } from '@/components/brand/SproutLogo';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { useLogout } from '@/features/auth/queries/use-logout';
import { useLogoutEverywhere } from '@/features/auth/queries/use-logout-everywhere';
import { getUserInitial } from '@/features/auth/utils/user-initial';
import { AuthDialog } from '@/features/auth/components/AuthDialog';
import { LanguageSwitcher } from '@/features/language/components/LanguageSwitcher';
import { TodayPlayerTime } from '@/features/player/components/TodayPlayerTime';

export const AppHeader = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { data: user, isPending: isUserPending } = useCurrentUser();
    const { mutate: logout, isPending: isLogoutPending } = useLogout();
    const { mutate: logoutEverywhere, isPending: isLogoutEverywherePending } = useLogoutEverywhere();
    const [logoutEverywhereOpen, setLogoutEverywhereOpen] = useState(false);
    const isOnAccountPage = useRouterState({
        select: (state) => state.location.pathname === '/account' || state.location.pathname.startsWith('/account/'),
    });

    const isPending = isLogoutPending || isLogoutEverywherePending;

    return (
        <header>
            <PageContainer className='flex h-[72px] items-center justify-between'>
                <div className='flex items-center gap-4'>
                    <Link to='/' className='rounded-md outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50'>
                        <SproutLogo />
                    </Link>
                    {user ? <TodayPlayerTime /> : null}
                </div>

                <div className='flex items-center gap-3'>
                    <LanguageSwitcher />
                    {user ? (
                        <>
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={
                                        <Button variant='outline' className='gap-2 pl-1.5 pr-3 font-normal'>
                                            <span
                                                aria-hidden='true'
                                                className='flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[13px] font-semibold text-primary-hover'
                                            >
                                                {getUserInitial(user)}
                                            </span>
                                            <span className='max-w-[256px] truncate'>{user.email}</span>
                                            <ChevronDownIcon />
                                        </Button>
                                    }
                                />
                                <DropdownMenuContent align='end' className='w-68 p-2'>
                                    <div className='flex items-center gap-3 px-2.5 pt-2 pb-3'>
                                        <span
                                            aria-hidden='true'
                                            className='flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-hover'
                                        >
                                            {getUserInitial(user)}
                                        </span>
                                        <div className='flex min-w-0 flex-col'>
                                            {user.displayName ? <span className='truncate text-[15px] font-semibold'>{user.displayName}</span> : null}
                                            <span className='truncate text-[13px] text-muted-foreground'>{user.email}</span>
                                        </div>
                                    </div>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={() => void navigate({ to: '/categories' })}>
                                        <Folder />
                                        My categories
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        className={isOnAccountPage ? 'bg-accent' : undefined}
                                        onClick={() => void navigate({ to: '/account' })}
                                    >
                                        <Settings />
                                        Account settings
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem disabled={isPending} onClick={() => logout()}>
                                        <LogOut />
                                        Log out
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        disabled={isPending}
                                        className='text-stop-foreground focus:bg-stop focus:text-stop-foreground'
                                        onClick={() => setLogoutEverywhereOpen(true)}
                                    >
                                        <LogOut />
                                        Log out everywhere
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                            <AlertDialog open={logoutEverywhereOpen} onOpenChange={setLogoutEverywhereOpen}>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Log out on all devices?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This ends your sessions in every browser and on every device, this one included. You will need to sign in
                                            again on each of them.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction disabled={isPending} onClick={() => logoutEverywhere()}>
                                            Log out everywhere
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </>
                    ) : isUserPending ? null : (
                        <AuthDialog triggerLabel={t('header.logIn')} />
                    )}
                </div>
            </PageContainer>
        </header>
    );
};
