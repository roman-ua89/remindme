import { AppHeader } from '@/components/layout/AppHeader';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { GuestHome } from '@/features/home/components/GuestHome';
import { SignedInHome } from '@/features/home/components/SignedInHome';

export const HomePage = () => {
    const { data: user } = useCurrentUser();

    return (
        <div className='flex-1'>
            <AppHeader />

            {user ? <SignedInHome /> : <GuestHome />}
        </div>
    );
};
