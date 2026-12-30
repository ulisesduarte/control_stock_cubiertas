import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, verifyPassword } from "../utils/password.js";

// hash de relleno: si el email no existe se compara igual, así la demora no delata qué emails tienen cuenta
const dummyHash = await hashPassword("relleno");

// entrar: revisa email y contraseña, y devuelve un pase (JWT) firmado que vence a las 12 horas
export const login = async ({ email, password }) => {
    const user = await prisma.user.findUnique({ where: { email }, omit: { passwordHash: false } });
    const valid = await verifyPassword(password, user?.passwordHash ?? dummyHash);

    // mismo mensaje para todos los casos, para no dar pistas de cuál falló
    if (!user || !valid || !user.active) {
        throw new AppError("Email o contraseña incorrectos", 401);
    }

    const token = jwt.sign({}, process.env.JWT_SECRET, { subject: String(user.id), expiresIn: "12h" });
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
};
