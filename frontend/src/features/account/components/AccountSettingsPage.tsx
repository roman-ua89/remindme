import { useState } from 'react';

import { AccountSettingsFrame } from '@/features/account/components/AccountSettingsFrame';
import { ChangeEmailCard } from '@/features/account/components/ChangeEmailCard';
import { ProfileCard } from '@/features/account/components/ProfileCard';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';

/** The Profile page (`/account`): the profile card and, beside it, the change email card when it is open. */
export const AccountSettingsPage = () => {
    const { data: user } = useCurrentUser();
    const [isEmailFormOpen, setIsEmailFormOpen] = useState(false);

    if (!user) return null;

    // A pending request keeps the card open, so its banner and links stay reachable after a reload.
    const isEmailFormVisible = isEmailFormOpen || user.pendingEmail !== null;

    return (
        <AccountSettingsFrame>
            <ProfileCard user={user} isEmailFormVisible={isEmailFormVisible} onChangeEmail={() => setIsEmailFormOpen(true)} />
            {isEmailFormVisible ? <ChangeEmailCard user={user} focusNewEmail={isEmailFormOpen} onClose={() => setIsEmailFormOpen(false)} /> : null}
        </AccountSettingsFrame>
    );
};
