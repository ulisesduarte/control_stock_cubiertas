import prisma from "../config/prisma.js";
import { hashPassword, temporaryPassword } from "../utils/password.js";

// crear un usuario: la contraseña nunca se guarda, solo su hash
export const createUser = async ({ password, ...data }) => {
    return prisma.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
};

// el empleado entra con una contraseña temporal, que se muestra una sola vez, y elige la suya
export const createWithTemporaryPassword = async (data) => {
    const password = temporaryPassword();
    return { ...(await createUser({ ...data, password, mustChangePassword: true })), temporaryPassword: password };
};

export const setPassword = async (id, password, mustChangePassword = false) => {
    return prisma.user.update({
        where: { id },
        data: { passwordHash: await hashPassword(password), mustChangePassword, passwordChangedAt: new Date() },
    });
};

export const resetPassword = async (id) => {
    const password = temporaryPassword();
    return { ...(await setPassword(id, password, true)), temporaryPassword: password };
};

// incluye los desactivados, para que el dueño vea quién tiene acceso y quién ya no
export const listUsers = async () => {
    return prisma.user.findMany({ orderBy: { name: "asc" } });
};

export const reactivateUser = async (id) => {
    return prisma.user.update({ where: { id }, data: { active: true } });
};

export const deactiveUser = async (id) => {
    return prisma.user.update({ where: { id }, data: { active: false } });
};
