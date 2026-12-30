import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

// ¿quién sos? lee el pase (Authorization: Bearer <token>) y deja el usuario en req.user
export const requireAuth = async (req, res, next) => {
    const token = req.headers.authorization?.replace(/^Bearer /, "");
    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
        throw new AppError("Tenés que iniciar sesión", 401);
    }

    // se consulta la base en cada pedido, así una baja o un cambio de rol valen al instante
    const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
    // si la contraseña cambió después de dar el pase, ese pase ya no sirve
    if (!user?.active || payload.pwd !== user.passwordChangedAt?.getTime()) {
        throw new AppError("Tenés que iniciar sesión", 401);
    }
    req.user = user;
    next();
};

// con una contraseña temporal no se puede usar la app hasta elegir una propia
export const requireOwnPassword = (req, res, next) => {
    if (req.user.mustChangePassword) {
        throw new AppError("Primero tenés que elegir tu contraseña", 403);
    }
    next();
};

// ¿podés hacer esto? va siempre después de requireAuth
export const requireOwner = (req, res, next) => {
    if (req.user.role !== "DUENO") {
        throw new AppError("No tenés permiso para hacer esto", 403);
    }
    next();
};

const COST_FIELDS = ["costPrice", "unitCost"];

// al empleado no le llegan los costos: se sacan de toda respuesta, así una ruta nueva también queda cubierta
export const hideCosts = (req, res, next) => {
    if (req.user.role !== "DUENO") {
        const sendJson = res.json.bind(res);
        res.json = (body) =>
            sendJson(JSON.parse(JSON.stringify(body, (key, value) => (COST_FIELDS.includes(key) ? undefined : value))));
    }
    next();
};
