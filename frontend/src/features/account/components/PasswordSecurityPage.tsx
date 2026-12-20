import { AccountSettingsFrame } from '@/features/account/components/AccountSettingsFrame';
import { PasswordSecurityCard } from '@/features/account/components/PasswordSecurityCard';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';

/** The Password & security page (`/account/security`). */
export const PasswordSecurityPage = () => {
    const { data: user } = useCurrentUser();

    if (!user) return null;

    return (
        <AccountSettingsFrame>
            <PasswordSecurityCard user={user} />
        </AccountSettingsFrame>
    );
};
