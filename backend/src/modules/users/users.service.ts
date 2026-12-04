import type { AdminUser, UpdateUserInput } from '@remindme/contracts/users';

import { prisma } from '../../lib/prisma.js';
import { badRequest, notFound } from '../../lib/errors.js';

function toAdminUserDto(user: {
    id: string;
    email: string;
    displayName: string | null;
    isActive: boolean;
    createdAt: Date;
    userRoles: Array<{ role: { code: string } }>;
}): AdminUser {
    return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        isActive: user.isActive,
        roles: user.userRoles.map((userRole) => userRole.role.code),
        createdAt: user.createdAt.toISOString(),
    };
}

export async function listUsers(): Promise<AdminUser[]> {
    const users = await prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
            userRoles: {
                include: { role: true },
            },
        },
    });

    return users.map(toAdminUserDto);
}

export async function getUser(userId: string): Promise<AdminUser> {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
            userRoles: {
                include: { role: true },
            },
        },
    });

    if (!user) {
        throw notFound('User not found');
    }

    return toAdminUserDto(user);
}

function sameIds(a: string[], b: string[]): boolean {
    const setA = new Set(a);
    const setB = new Set(b);
    return setA.size === setB.size && [...setA].every((id) => setB.has(id));
}

export async function updateUser(userId: string, input: UpdateUserInput): Promise<AdminUser> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        throw notFound('User not found');
    }

    await prisma.$transaction(async (tx) => {
        let rolesChanged = false;

        if (input.roleCodes) {
            const roles = await tx.role.findMany({
                where: { code: { in: input.roleCodes } },
            });

            if (roles.length !== input.roleCodes.length) {
                throw badRequest('One or more roles are invalid');
            }

            const currentRoles = await tx.userRole.findMany({ where: { userId }, select: { roleId: true } });
            rolesChanged = !sameIds(
                currentRoles.map((userRole) => userRole.roleId),
                roles.map((role) => role.id),
            );

            if (rolesChanged) {
                await tx.userRole.deleteMany({ where: { userId } });
                await tx.userRole.createMany({
                    data: roles.map((role) => ({
                        userId,
                        roleId: role.id,
                    })),
                });
            }
        }

        await tx.user.update({
            where: { id: userId },
            data: {
                ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
                ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
                // Roles and permissions are signed into the session JWT. Bumping tokenVersion ends the user's sessions,
                // so they sign in again and get a token with the new roles, instead of keeping the old ones for 7 days.
                ...(rolesChanged ? { tokenVersion: { increment: 1 } } : {}),
            },
        });
    });

    return getUser(userId);
}
