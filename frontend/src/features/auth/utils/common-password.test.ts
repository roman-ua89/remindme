import { beforeEach, describe, expect, it, vi } from 'vitest';

const DICTIONARY_MODULE = '@zxcvbn-ts/language-common';

// Each test imports a fresh copy of the helper, so the list cached by an earlier test is not reused.
const loadIsCommonPassword = async () => {
    const { isCommonPassword } = await import('./common-password');

    return isCommonPassword;
};

describe('isCommonPassword', () => {
    beforeEach(() => {
        vi.doUnmock(DICTIONARY_MODULE);
        vi.resetModules();
    });

    it('is true for a listed password, whatever its case', async () => {
        const isCommonPassword = await loadIsCommonPassword();

        await expect(isCommonPassword('password')).resolves.toBe(true);
        await expect(isCommonPassword('Password')).resolves.toBe(true);
        await expect(isCommonPassword('PASSWORD')).resolves.toBe(true);
    });

    it('is false for a password that is not listed', async () => {
        const isCommonPassword = await loadIsCommonPassword();

        await expect(isCommonPassword('Tq7-vember-Lamp!')).resolves.toBe(false);
    });

    it('is false when the list fails to load, and the next call loads it again', async () => {
        vi.doMock(DICTIONARY_MODULE, () => {
            throw new Error('Failed to fetch dynamically imported module');
        });
        const isCommonPassword = await loadIsCommonPassword();

        await expect(isCommonPassword('password')).resolves.toBe(false);

        vi.doMock(DICTIONARY_MODULE, () => ({ dictionary: { 'passwords-common': ['password'] } }));

        await expect(isCommonPassword('password')).resolves.toBe(true);
    });
});
