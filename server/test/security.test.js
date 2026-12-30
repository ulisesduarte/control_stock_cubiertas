import "../scripts/assert-test-db.js";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import app from "../src/app.js";
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";

const PASSWORD = "clave-de-prueba";
let server;
let url;

before(async () => {
    await prisma.$executeRaw`TRUNCATE "User" RESTART IDENTITY CASCADE`;
    await createUser({ name: "Persona A", email: "a@prueba.test", password: PASSWORD, role: "DUENO" });
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    url = `http://localhost:${server.address().port}`;
});

after(async () => {
    server.close();
    await prisma.$disconnect();
});

const login = (password) => fetch(`${url}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "a@prueba.test", password }),
});

test("después de 10 intentos fallidos el login se frena, aunque la clave sea correcta", async () => {
    // entrar bien no gasta intentos
    for (let i = 0; i < 3; i++) assert.equal((await login(PASSWORD)).status, 200);

    for (let i = 1; i <= 9; i++) assert.equal((await login("otra-clave")).status, 401, `intento ${i}`);
    assert.equal((await login(PASSWORD)).status, 200); // con 9 fallidos todavía entra
    assert.equal((await login("otra-clave")).status, 401);

    const blocked = await login(PASSWORD);
    assert.equal(blocked.status, 429);
    assert.match((await blocked.json()).error, /Demasiados intentos/);
    assert.equal((await fetch(`${url}/health`)).status, 200); // el resto de la app sigue andando
});

test("solo el frontend está permitido y los encabezados de seguridad están", async () => {
    const { headers } = await fetch(`${url}/health`, { headers: { Origin: "http://otra-pagina.test" } });
    assert.equal(headers.get("access-control-allow-origin"), process.env.CORS_ORIGIN || "http://localhost:5173");
    assert.equal(headers.get("x-content-type-options"), "nosniff");
    assert.equal(headers.get("x-powered-by"), null);
});
