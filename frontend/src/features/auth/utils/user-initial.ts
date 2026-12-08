import type { User } from '@remindme/contracts/auth';

/** The letter shown in an avatar: the first letter of the display name, or of the email when no name is set. */
export function getUserInitial(user: Pick<User, 'email' | 'displayName'>): string {
    const source = user.displayName?.trim() || user.email;
    const [first = ''] = Array.from(source);
    return first.toUpperCase();
}
