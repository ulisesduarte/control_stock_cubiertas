import { Router } from "express";
import { getUsers, postUser, removeUser } from "../controllers/user.controller.js";
import { requireOwner } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createUserSchema } from "../validators/user.validator.js";

const router = Router();

// todo lo de usuarios es solo del dueño
router.use(requireOwner);

router.get("/", getUsers);
router.post("/", validate(createUserSchema), postUser);
router.delete("/:id", removeUser);

export default router;
