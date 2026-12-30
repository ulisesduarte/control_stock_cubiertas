import { z } from "zod";

export const createUserSchema = z.object({
    name: z.string().trim().min(3),
    email: z.email().toLowerCase(),
    password: z.string().min(8),
    role: z.enum(["DUENO", "EMPLEADO"]).default("EMPLEADO"),
});
