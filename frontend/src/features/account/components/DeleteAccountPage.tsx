import { AccountSettingsFrame } from '@/features/account/components/AccountSettingsFrame';
import { DeleteAccountCard } from '@/features/account/components/DeleteAccountCard';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';

/** The Delete account page (`/account/delete`). */
export const DeleteAccountPage = () => {
    const { data: user } = useCurrentUser();

    if (!user) return null;

    return (
        <AccountSettingsFrame>
            <DeleteAccountCard user={user} />
        </AccountSettingsFrame>
    );
};
