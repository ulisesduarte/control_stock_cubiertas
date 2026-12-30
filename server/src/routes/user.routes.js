import { Router } from "express";
import { postUser } from "../controllers/user.controller.js";
import { requireOwner } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createUserSchema } from "../validators/user.validator.js";

const router = Router();

router.post("/", requireOwner, validate(createUserSchema), postUser);

export default router;
