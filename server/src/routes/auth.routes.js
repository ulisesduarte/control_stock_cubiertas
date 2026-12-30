import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { postLogin, postPassword } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { changePasswordSchema, loginSchema } from "../validators/auth.validator.js";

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
router.post("/password", requireAuth, loginLimit, validate(changePasswordSchema), postPassword);

export default router;
