import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

// devuelve "sal:hash"; la sal es al azar, así dos contraseñas iguales quedan guardadas distinto
export const hashPassword = async (password) => {
    const salt = randomBytes(16).toString("hex");
    const hash = await scryptAsync(password, salt, 64);
    return `${salt}:${hash.toString("hex")}`;
};

// repite la cuenta con la misma sal y compara; timingSafeEqual tarda siempre lo mismo, para no dar pistas
export const verifyPassword = async (password, stored) => {
    const [salt, hash] = stored.split(":");
    return timingSafeEqual(await scryptAsync(password, salt, 64), Buffer.from(hash, "hex"));
};
