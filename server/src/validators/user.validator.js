import { z } from "zod";

export const passwordSchema = z.string().min(8);

export const createUserSchema = z.object({
    name: z.string().trim().min(3),
    email: z.email().toLowerCase(),
    role: z.enum(["DUENO", "EMPLEADO"]).default("EMPLEADO"),
});
