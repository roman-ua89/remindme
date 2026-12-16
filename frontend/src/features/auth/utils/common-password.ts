/**
 * The common-password list is a large dictionary, so it is loaded on first use instead of with the app. The promise is
 * kept, so the list is fetched and turned into a Set once.
 */
let commonPasswords: Promise<Set<string>> | undefined;

const loadCommonPasswords = (): Promise<Set<string>> => {
    commonPasswords ??= import('@zxcvbn-ts/language-common').then(({ dictionary }) => new Set(dictionary['passwords-common']));

    return commonPasswords;
};

/**
 * True when the whole password is on the common-password list, ignoring case: the same rule as the API's isCommonPassword.
 * If the list cannot be loaded (for example a dropped connection), the form does not block the password, and the API still
 * refuses a common one.
 */
export async function isCommonPassword(password: string): Promise<boolean> {
    try {
        const passwords = await loadCommonPasswords();

        return passwords.has(password.toLowerCase());
    } catch {
        // Forget the failed load, so the next check tries again.
        commonPasswords = undefined;

        return false;
    }
}
