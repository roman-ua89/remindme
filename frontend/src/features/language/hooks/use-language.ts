import { useTranslation } from 'react-i18next';

import type { Language } from '@remindme/contracts/auth';

import { useUpdateUserSettings } from '@/features/account/queries/use-update-user-settings';
import { useCurrentUser } from '@/features/auth/queries/use-current-user';
import { applyLanguage, getCurrentLanguage, toLanguage } from '@/i18n';

/**
 * The interface language and how to change it, for the header switcher. A guest's pick stays in this browser. A signed-in
 * user's pick is saved to the account. Applying the account's saved language on load is `AccountLanguageSync`'s job.
 */
export const useLanguage = () => {
    // Subscribing to i18n re-renders the switcher when the language changes.
    const { i18n } = useTranslation();
    const { data: user } = useCurrentUser();
    const { mutate: saveSettings } = useUpdateUserSettings();

    const setLanguage = (language: Language) => {
        const previous = getCurrentLanguage();
        if (language === previous) return;

        applyLanguage(language);
        if (!user) return;

        // Saved to the account; if the save fails, the account still has the old language, so the page goes back to it.
        saveSettings({ language }, { onError: () => applyLanguage(previous) });
    };

    return { language: toLanguage(i18n.language), setLanguage };
};
