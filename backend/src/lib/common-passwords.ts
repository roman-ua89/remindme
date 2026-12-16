import { dictionary } from '@zxcvbn-ts/language-common';

/** The passwords-common dictionary (frequently used passwords, all lowercase), built into a Set once when the module loads. */
const COMMON_PASSWORDS = new Set(dictionary['passwords-common']);

/**
 * True when the whole password is on the common-password list, ignoring case. A password that only contains a common
 * word is not a match.
 */
export function isCommonPassword(password: string): boolean {
    return COMMON_PASSWORDS.has(password.toLowerCase());
}
