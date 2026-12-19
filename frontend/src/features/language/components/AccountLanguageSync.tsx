import { useEffect } from 'react';

import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { applyLanguage, getCurrentLanguage } from '@/i18n';

/**
 * Applies the signed-in account's saved language once the current user has loaded, so the account wins over a guest's
 * choice in this browser. Mounted once in the root route, so it runs on every page, including those with no header switcher.
 */
export const AccountLanguageSync = () => {
    const { data: user } = useCurrentUser();
    const accountLanguage = user?.settings.language;

    useEffect(() => {
        if (accountLanguage && accountLanguage !== getCurrentLanguage()) applyLanguage(accountLanguage);
    }, [accountLanguage]);

    return null;
};
