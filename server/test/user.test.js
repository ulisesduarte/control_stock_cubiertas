import "../scripts/assert-test-db.js";
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";
import { verifyPassword } from "../src/utils/password.js";
import { createUserSchema } from "../src/validators/user.validator.js";

beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "User" RESTART IDENTITY CASCADE`;
});

after(() => prisma.$disconnect());

const newUser = (email) => createUser({ name: "Prueba", email, password: "clave-de-prueba", role: "EMPLEADO" });

test("la contraseña se guarda cifrada y nunca sale en las respuestas", async () => {
    const user = await newUser("a@prueba.test");
    assert.equal("passwordHash" in user, false);
    assert.equal("password" in user, false);

    const other = await newUser("b@prueba.test");
    const [a, b] = await prisma.user.findMany({ omit: { passwordHash: false }, orderBy: { id: "asc" } });
    assert.equal(a.id, user.id);
    assert.equal(b.id, other.id);
    assert.equal(a.passwordHash.includes("clave-de-prueba"), false);
    assert.notEqual(a.passwordHash, b.passwordHash); // misma contraseña, distinta sal

    assert.equal(await verifyPassword("clave-de-prueba", a.passwordHash), true);
    assert.equal(await verifyPassword("otra-clave", a.passwordHash), false);
});

test("no se repiten emails, aunque cambien las mayúsculas", async () => {
    const parse = (email) => ({ ...createUserSchema.parse({ name: "Prueba", email }), password: "clave-de-prueba" });
    const first = parse("ana@prueba.test");
    assert.equal(first.role, "EMPLEADO"); // sin aclarar el rol, el de menos permisos

    await createUser(first);
    await assert.rejects(createUser(parse("ANA@prueba.test")), { code: "P2002" });
});
