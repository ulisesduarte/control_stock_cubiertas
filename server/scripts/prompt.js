import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { passwordSchema } from "../src/validators/user.validator.js";

let hidden = false;
const output = new Writable({
    write(chunk, encoding, done) {
        if (!hidden) process.stdout.write(chunk);
        done();
    },
});
export const rl = createInterface({ input: process.stdin, output, terminal: true });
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

export const askNewPassword = async () => {
    const password = await askHidden("Contraseña (mínimo 8 caracteres, no se ve al escribir): ");
    if (password !== (await askHidden("Repetí la contraseña: "))) throw new Error("Las contraseñas no coinciden. No se guardó nada.");
    if (!passwordSchema.safeParse(password).success) throw new Error("La contraseña es muy corta. No se guardó nada.");
    return password;
};
