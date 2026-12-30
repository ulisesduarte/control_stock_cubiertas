import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { setPassword } from "./user.service.js";

// hash de relleno: si el email no existe se compara igual, así la demora no delata qué emails tienen cuenta
const dummyHash = await hashPassword("relleno");

// pase (JWT) firmado que vence a las 12 horas. Lleva cuándo se cambió la contraseña, para que requireAuth
// rechace los pases anteriores al último cambio
const startSession = (user) => ({
    token: jwt.sign({ pwd: user.passwordChangedAt?.getTime() }, process.env.JWT_SECRET, { subject: String(user.id), expiresIn: "12h" }),
    user: { id: user.id, name: user.name, email: user.email, role: user.role, mustChangePassword: user.mustChangePassword },
});

// entrar: revisa email y contraseña, y devuelve un pase
export const login = async ({ email, password }) => {
    const user = await prisma.user.findUnique({ where: { email }, omit: { passwordHash: false } });
    const valid = await verifyPassword(password, user?.passwordHash ?? dummyHash);

    // mismo mensaje para todos los casos, para no dar pistas de cuál falló
    if (!user || !valid || !user.active) {
        throw new AppError("Email o contraseña incorrectos", 401);
    }

    return startSession(user);
};

// cada persona cambia la suya; devuelve un pase nuevo, porque el que tenía deja de servir
export const changePassword = async (id, { current, password }) => {
    const user = await prisma.user.findUnique({ where: { id }, omit: { passwordHash: false } });
    if (!(await verifyPassword(current, user.passwordHash))) {
        throw new AppError("La contraseña actual no es correcta", 400); // 401 cerraría la sesión en la pantalla
    }
    return startSession(await setPassword(id, password));
};
