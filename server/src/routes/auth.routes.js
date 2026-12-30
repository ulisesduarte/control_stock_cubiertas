import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { postLogin } from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema } from "../validators/auth.validator.js";

const router = Router();

// frena a quien prueba contraseñas: 10 intentos fallidos cada 15 minutos por conexión (IP)
// shortcut: la cuenta vive en memoria y usa la IP directa; al publicar detrás de un proxy, configurar "trust proxy"
const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    message: { error: "Demasiados intentos. Esperá 15 minutos y volvé a probar" },
});

router.post("/login", loginLimit, validate(loginSchema), postLogin);

export default router;
