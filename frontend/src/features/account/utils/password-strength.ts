import { PASSWORD_MIN_LENGTH } from '@remindme/contracts/auth';

type Score = 1 | 2 | 3 | 4;
type Label = 'Too short' | 'Weak' | 'Fair' | 'Good' | 'Strong';

export type PasswordStrength = {
    /** 1 (weakest) to 4 (strongest): the number of meter bars to fill. */
    score: Score;
    label: Label;
};

/** Very common passwords, compared in lowercase. Matching one caps the score at 1. */
const COMMON_PASSWORDS = new Set([
    '123456',
    '1234567',
    '12345678',
    '123456789',
    '1234567890',
    '111111',
    '123123',
    '000000',
    'password',
    'password1',
    'password123',
    'qwerty',
    'qwerty123',
    'qwertyuiop',
    'abc123',
    'abcdef',
    'letmein',
    'welcome',
    'admin',
    'iloveyou',
    'monkey',
    'dragon',
    'sunshine',
    'princess',
    'football',
    'master',
]);

/** Lowercase letters, uppercase letters and digits (Unicode-aware, so Cyrillic counts); anything else is the fourth class. */
const CHARACTER_CLASSES = [/\p{Ll}/u, /\p{Lu}/u, /\p{Nd}/u, /[^\p{Ll}\p{Lu}\p{Nd}]/u];

const LABEL_BY_SCORE: Record<Score, Exclude<Label, 'Too short'>> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
};

/**
 * Advisory only: it never blocks a submit. Passwords under the minimum length score 1 ("Too short"). Otherwise the score
 * starts at 1 and gains a point for 10+ characters, for 2+ character classes, and for 12+ characters with 3+ classes.
 * A common password, or one repeated character, caps the score at 1.
 */
export function getPasswordStrength(password: string): PasswordStrength {
    const length = [...password].length;

    if (length < PASSWORD_MIN_LENGTH) {
        return { score: 1, label: 'Too short' };
    }

    if (COMMON_PASSWORDS.has(password.toLowerCase()) || new Set(password).size === 1) {
        return { score: 1, label: 'Weak' };
    }

    const classes = CHARACTER_CLASSES.filter((pattern) => pattern.test(password)).length;
    const bonuses = [length >= 10, classes >= 2, length >= 12 && classes >= 3].filter(Boolean).length;
    // 1 plus at most three bonuses, so always within 1–4.
    const score = (1 + bonuses) as Score;

    return { score, label: LABEL_BY_SCORE[score] };
}
