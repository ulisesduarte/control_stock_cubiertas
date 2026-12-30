// crea un usuario DUENO desde la terminal: npm run create-owner
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";
import { createUserSchema } from "../src/validators/user.validator.js";
import { askNewPassword, rl } from "./prompt.js";

try {
    const name = await rl.question("Nombre: ");
    const email = await rl.question("Email: ");
    const password = await askNewPassword();
    const result = createUserSchema.safeParse({ name, email: email.trim(), role: "DUENO" });
    if (!result.success) {
        const fields = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
        throw new Error(`Datos inválidos: ${fields}. No se creó nada.`);
    }
    const user = await createUser({ ...result.data, password });
    console.log(`Dueño creado: ${user.name} (${user.email})`);
} catch (error) {
    console.error(error.code === "P2002" ? "Ya existe un usuario con ese email." : error.message);
    process.exitCode = 1;
} finally {
    rl.close();
    await prisma.$disconnect();
}
