// cambia la contraseña de una cuenta sin saber la anterior, para el dueño que se la olvidó: npm run reset-password
import prisma from "../src/config/prisma.js";
import { setPassword } from "../src/services/user.service.js";
import { askNewPassword, rl } from "./prompt.js";

try {
    const email = (await rl.question("Email de la cuenta: ")).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new Error("No hay ninguna cuenta con ese email.");
    await setPassword(user.id, await askNewPassword());
    console.log(`Contraseña cambiada: ${user.name} (${user.email})`);
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
} finally {
    rl.close();
    await prisma.$disconnect();
}
