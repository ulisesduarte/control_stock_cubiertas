import "../scripts/assert-test-db.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";

const PASSWORD = "clave-de-prueba";
let server;
let user;

before(() => new Promise((resolve) => { server = app.listen(0, resolve); }));

beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "User" RESTART IDENTITY CASCADE`;
    user = await createUser({ name: "Prueba", email: "ana@prueba.test", password: PASSWORD, role: "EMPLEADO" });
});

after(async () => {
    server.close();
    await prisma.$disconnect();
});

const login = (body) => post("/api/auth/login", body);

const post = async (path, body, token) => {
    const res = await fetch(`http://localhost:${server.address().port}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
};

test("login correcto devuelve un pase firmado que vence a las 12 horas", async () => {
    const { status, body } = await login({ email: "ANA@prueba.test", password: PASSWORD });
    assert.equal(status, 200);
    assert.deepEqual(body.user, { id: user.id, name: "Prueba", email: "ana@prueba.test", role: "EMPLEADO", mustChangePassword: false });

    const payload = jwt.verify(body.token, process.env.JWT_SECRET);
    assert.equal(payload.sub, String(user.id));
    assert.equal(payload.exp - payload.iat, 12 * 60 * 60);
    assert.throws(() => jwt.verify(body.token, "otra-clave-secreta"));
});

test("clave incorrecta, email inexistente y usuario desactivado responden lo mismo", async () => {
    const wrongPassword = await login({ email: user.email, password: "otra-clave" });
    const unknownEmail = await login({ email: "nadie@prueba.test", password: PASSWORD });
    await prisma.user.update({ where: { id: user.id }, data: { active: false } });
    const inactive = await login({ email: user.email, password: PASSWORD });

    assert.deepEqual(wrongPassword, { status: 401, body: { error: "Email o contraseña incorrectos" } });
    assert.deepEqual(unknownEmail, wrongPassword);
    assert.deepEqual(inactive, wrongPassword);
});

test("login sin contraseña devuelve 400", async () => {
    assert.equal((await login({ email: user.email })).status, 400);
});

test("cambiar la contraseña pide la actual y cierra las otras sesiones", async () => {
    const { body: { token } } = await login({ email: user.email, password: PASSWORD });
    const change = (current, password) => post("/api/auth/password", { current, password }, token);

    assert.equal((await change("otra-clave", "clave-nueva-1")).status, 400); // no sabe la actual
    assert.equal((await change(PASSWORD, "corta")).status, 400);
    assert.equal((await change(PASSWORD, PASSWORD)).status, 400); // la misma de antes

    const changed = await change(PASSWORD, "clave-nueva-1");
    assert.equal(changed.status, 200);
    assert.equal((await change("clave-nueva-1", "clave-nueva-2")).status, 401); // el pase viejo ya no sirve
    assert.equal((await post("/api/auth/password", { current: "clave-nueva-1", password: "clave-nueva-2" }, changed.body.token)).status, 200);

    assert.equal((await login({ email: user.email, password: PASSWORD })).status, 401);
    assert.equal((await login({ email: user.email, password: "clave-nueva-2" })).status, 200);
});
