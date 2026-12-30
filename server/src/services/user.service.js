import prisma from "../config/prisma.js";
import { hashPassword } from "../utils/password.js";

// crear un usuario: la contraseña nunca se guarda, solo su hash
export const createUser = async ({ password, ...data }) => {
    return prisma.user.create({ data: { ...data, passwordHash: await hashPassword(password) } });
};
