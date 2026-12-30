// crea un usuario DUENO desde la terminal: npm run create-owner
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";
import { createUserSchema } from "../src/validators/user.validator.js";

let hidden = false;
const output = new Writable({
    write(chunk, encoding, done) {
        if (!hidden) process.stdout.write(chunk);
        done();
    },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });
rl.on("SIGINT", () => process.exit(1));

// pregunta sin mostrar lo que se escribe
const askHidden = async (question) => {
    process.stdout.write(question);
    hidden = true;
    const answer = await rl.question("");
    hidden = false;
    process.stdout.write("\n");
    return answer;
};

try {
    const name = await rl.question("Nombre: ");
    const email = await rl.question("Email: ");
    const password = await askHidden("Contraseña (mínimo 8 caracteres, no se ve al escribir): ");
    const repeated = await askHidden("Repetí la contraseña: ");
    const result = createUserSchema.safeParse({ name, email: email.trim(), password, role: "DUENO" });

    if (password !== repeated) {
        console.error("Las contraseñas no coinciden. No se creó nada.");
        process.exitCode = 1;
    } else if (!result.success) {
        const fields = result.error.issues.map((issue) => issue.path.join(".")).join(", ");
        console.error(`Datos inválidos: ${fields}. No se creó nada.`);
        process.exitCode = 1;
    } else {
        const user = await createUser(result.data);
        console.log(`Dueño creado: ${user.name} (${user.email})`);
    }
} catch (error) {
    console.error(error.code === "P2002" ? "Ya existe un usuario con ese email." : error.message);
    process.exitCode = 1;
} finally {
    rl.close();
    await prisma.$disconnect();
}
