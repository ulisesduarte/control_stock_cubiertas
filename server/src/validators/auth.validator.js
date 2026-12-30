import { z } from "zod";
import { passwordSchema } from "./user.validator.js";

export const loginSchema = z.object({
    email: z.email().toLowerCase(),
    password: z.string().min(1),
});

export const changePasswordSchema = z.object({
    current: z.string().min(1),
    password: passwordSchema,
}).refine((data) => data.password !== data.current, { path: ["password"], message: "Tiene que ser distinta de la actual" });
