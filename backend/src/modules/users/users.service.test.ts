import { afterEach, describe, expect, it, vi } from 'vitest';

import { updateUser } from './users.service.js';

const mocks = vi.hoisted(() => ({
    findUser: vi.fn(),
    updateUser: vi.fn(),
    findRoles: vi.fn(),
    findUserRoles: vi.fn(),
    deleteUserRoles: vi.fn(),
    createUserRoles: vi.fn(),
}));

vi.mock('../../lib/prisma.js', () => {
    const client = {
        user: { findUnique: mocks.findUser, update: mocks.updateUser },
        role: { findMany: mocks.findRoles },
        userRole: {
            findMany: mocks.findUserRoles,
            deleteMany: mocks.deleteUserRoles,
            createMany: mocks.createUserRoles,
        },
        $transaction: (callback: (tx: unknown) => Promise<unknown>) => callback(client),
    };
    return { prisma: client };
});

const USER = {
    id: '6f1c2b8e-0000-4000-8000-000000000001',
    email: 'user@example.com',
    displayName: null,
    isActive: true,
    createdAt: new Date('2026-11-01T00:00:00Z'),
    userRoles: [{ role: { code: 'user' } }],
};

const ROLE_USER = { id: 'role-user', code: 'user' };
const ROLE_ADMIN = { id: 'role-admin', code: 'admin' };

afterEach(() => {
    for (const mock of Object.values(mocks)) mock.mockReset();
});

describe('updateUser', () => {
    it('ends the user’s sessions when their roles change, since roles are signed into the JWT', async () => {
        mocks.findUser.mockResolvedValue(USER);
        mocks.findRoles.mockResolvedValue([ROLE_USER, ROLE_ADMIN]);
        mocks.findUserRoles.mockResolvedValue([{ roleId: ROLE_USER.id }]);

        await updateUser(USER.id, { roleCodes: ['user', 'admin'] });

        expect(mocks.createUserRoles).toHaveBeenCalledWith({
            data: [
                { userId: USER.id, roleId: ROLE_USER.id },
                { userId: USER.id, roleId: ROLE_ADMIN.id },
            ],
        });
        expect(mocks.updateUser).toHaveBeenCalledWith({
            where: { id: USER.id },
            data: { tokenVersion: { increment: 1 } },
        });
    });

    it('keeps the sessions when the same roles are sent again', async () => {
        mocks.findUser.mockResolvedValue(USER);
        mocks.findRoles.mockResolvedValue([ROLE_USER]);
        mocks.findUserRoles.mockResolvedValue([{ roleId: ROLE_USER.id }]);

        await updateUser(USER.id, { roleCodes: ['user'], displayName: 'Ann' });

        expect(mocks.deleteUserRoles).not.toHaveBeenCalled();
        expect(mocks.updateUser).toHaveBeenCalledWith({ where: { id: USER.id }, data: { displayName: 'Ann' } });
    });

    it('keeps the sessions when no roles are sent', async () => {
        mocks.findUser.mockResolvedValue(USER);

        await updateUser(USER.id, { isActive: false });

        expect(mocks.findUserRoles).not.toHaveBeenCalled();
        expect(mocks.updateUser).toHaveBeenCalledWith({ where: { id: USER.id }, data: { isActive: false } });
    });
});
