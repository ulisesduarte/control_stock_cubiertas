import { randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

const WORDS = [
    "arena", "asfalto", "azul", "bosque", "camino", "campo", "curva", "faro", "freno", "goma", "llanta",
    "lluvia", "monte", "motor", "norte", "nube", "piedra", "pista", "plaza", "puente", "rojo", "rueda",
    "ruta", "taller", "tuerca", "valle", "verde", "viento", "volante",
];
const randomWord = () => WORDS[randomInt(WORDS.length)];

// fácil de dictar, por ejemplo rueda-4827-norte.
// shortcut: son unos 7 millones de combinaciones; alcanza porque dura hasta el primer ingreso y el login frena los intentos
export const temporaryPassword = () => `${randomWord()}-${randomInt(1000, 10000)}-${randomWord()}`;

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
