import { describe, expect, it } from 'vitest';

import { isCommonPassword } from './common-passwords.js';

describe('isCommonPassword', () => {
    it.each(['password', '123456', 'qwerty'])('flags the listed password %s', (password) => {
        expect(isCommonPassword(password)).toBe(true);
    });

    it('ignores case, so a listed password typed with capitals is still flagged', () => {
        expect(isCommonPassword('Password')).toBe(true);
        expect(isCommonPassword('PASSWORD')).toBe(true);
        expect(isCommonPassword('QwErTy')).toBe(true);
    });

    it('does not flag a password that is not on the list', () => {
        expect(isCommonPassword('correct-password')).toBe(false);
        expect(isCommonPassword('brand-new-password')).toBe(false);
    });

    it('matches the whole password only, not a common word inside a longer one', () => {
        expect(isCommonPassword('mypassword2026')).toBe(false);
        expect(isCommonPassword('password-is-unique')).toBe(false);
    });

    it('does not trim the password, so a listed password with a space is not the same entry', () => {
        expect(isCommonPassword(' password')).toBe(false);
    });
});
