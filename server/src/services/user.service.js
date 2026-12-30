import prisma from "../config/prisma.js";
import { hashPassword } from "../utils/password.js";

// crear un usuario: la contraseña nunca se guarda, solo su hash
export const createUser = async ({ password, ...data }) => {
    return prisma.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
};

// incluye los desactivados, para que el dueño vea quién tiene acceso y quién ya no
export const listUsers = async () => {
    return prisma.user.findMany({ orderBy: { name: "asc" } });
};

export const deactiveUser = async (id) => {
    return prisma.user.update({ where: { id }, data: { active: false } });
};
