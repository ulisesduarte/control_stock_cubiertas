import "../scripts/assert-test-db.js";
import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import prisma from "../src/config/prisma.js";
import { createUser } from "../src/services/user.service.js";

let server;
let owner;
let employee;

before(() => new Promise((resolve) => { server = app.listen(0, resolve); }));

beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "StockMovement", "SaleItem", "Sale", "Customer", "Product", "User" RESTART IDENTITY CASCADE`;
    owner = await createUser({ name: "Persona A", email: "a@prueba.test", password: "clave-de-prueba", role: "DUENO" });
    employee = await createUser({ name: "Persona B", email: "b@prueba.test", password: "clave-de-prueba", role: "EMPLEADO" });
});

after(async () => {
    server.close();
    await prisma.$disconnect();
});

const tokenFor = (user, options) =>
    jwt.sign({}, process.env.JWT_SECRET, { subject: String(user.id), expiresIn: "1h", ...options });

const call = async (method, path, token, body) => {
    const res = await fetch(`http://localhost:${server.address().port}${path}`, {
        method,
        headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
        body: body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json().catch(() => null) }; // el Excel no es JSON
};

const OWNER_ONLY = [
    ["POST", "/api/products"], ["PATCH", "/api/products/1"], ["DELETE", "/api/products/1"],
    ["POST", "/api/products/1/ingresses"], ["POST", "/api/products/1/adjustments"], ["GET", "/api/products/1/movements"],
    ["DELETE", "/api/customers/1"], ["POST", "/api/sales/1/cancel"], ["POST", "/api/users"],
    ["GET", "/api/users"], ["DELETE", "/api/users/1"],
    ["POST", "/api/users/1/reactivate"], ["POST", "/api/users/1/temporary-password"],
    ["GET", "/api/reports/summary"], ["GET", "/api/reports/periods"], ["GET", "/api/reports/ranking"],
    ["GET", "/api/reports/sales"], ["GET", "/api/reports/sales/excel"],
];
const EVERYONE = [
    ["GET", "/api/products"], ["GET", "/api/products/1"],
    ["GET", "/api/customers"], ["GET", "/api/customers/1"], ["POST", "/api/customers"], ["PATCH", "/api/customers/1"],
    ["GET", "/api/sales"], ["GET", "/api/sales/1"], ["POST", "/api/sales"],
];

test("sin pase, ninguna ruta responde", async () => {
    for (const [method, path] of [...OWNER_ONLY, ...EVERYONE]) {
        assert.equal((await call(method, path)).status, 401, `${method} ${path}`);
    }
});

test("cada rol llega solo a lo que le corresponde", async () => {
    // la base está vacía: 400 o 404 quiere decir que pasó el control de permisos
    for (const [method, path] of OWNER_ONLY) {
        assert.equal((await call(method, path, tokenFor(employee))).status, 403, `empleado ${method} ${path}`);
        assert.ok([200, 400, 404].includes((await call(method, path, tokenFor(owner))).status), `dueño ${method} ${path}`);
    }
    for (const [method, path] of EVERYONE) {
        assert.ok([200, 400, 404].includes((await call(method, path, tokenFor(employee))).status), `empleado ${method} ${path}`);
    }
});

test("pases vencidos, falsos o de usuarios desactivados se rechazan", async () => {
    const forged = jwt.sign({}, "otra-clave-secreta", { subject: String(owner.id) });
    const unsigned = jwt.sign({}, "", { subject: String(owner.id), algorithm: "none" });
    const active = tokenFor(employee);
    assert.equal((await call("GET", "/api/products", active)).status, 200);
    await prisma.user.update({ where: { id: employee.id }, data: { active: false } });

    for (const [name, token] of Object.entries({
        vencido: tokenFor(owner, { expiresIn: -1 }), forged, unsigned, desactivado: active,
        inexistente: tokenFor({ id: 999 }), basura: "abc",
    })) {
        assert.equal((await call("GET", "/api/products", token)).status, 401, name);
    }
});

test("el empleado edita clientes pero no puede desactivarlos por esa vía", async () => {
    const { id } = await prisma.customer.create({ data: { name: "Cliente" } });
    const path = `/api/customers/${id}`;
    assert.equal((await call("PATCH", path, tokenFor(employee), { phone: "123" })).status, 200);
    assert.equal((await call("PATCH", path, tokenFor(employee), { active: false })).status, 403);
    assert.equal((await call("PATCH", path, tokenFor(owner), { active: false })).status, 200);
});

test("el empleado nuevo entra con una contraseña temporal y no usa la app hasta elegir la suya", async () => {
    const data = { name: "Persona C", email: "c@prueba.test" };
    const created = await call("POST", "/api/users", tokenFor(owner), data);
    assert.equal(created.status, 201);
    assert.equal(created.body.role, "EMPLEADO");
    assert.equal("passwordHash" in created.body, false);
    assert.equal((await call("POST", "/api/users", tokenFor(owner), data)).status, 409);

    const temporary = created.body.temporaryPassword;
    const { body: users } = await call("GET", "/api/users", tokenFor(owner));
    assert.doesNotMatch(JSON.stringify(users), new RegExp(temporary)); // se muestra una sola vez

    const login = await call("POST", "/api/auth/login", null, { email: data.email, password: temporary });
    assert.equal(login.body.user.mustChangePassword, true);
    for (const [method, path] of EVERYONE) {
        assert.equal((await call(method, path, login.body.token)).status, 403, `${method} ${path}`);
    }

    const changed = await call("POST", "/api/auth/password", login.body.token, { current: temporary, password: "clave-propia" });
    assert.equal(changed.body.user.mustChangePassword, false);
    assert.equal((await call("GET", "/api/products", changed.body.token)).status, 200);
});

test("el dueño pone una contraseña temporal: la anterior y sus sesiones dejan de servir", async () => {
    const active = tokenFor(employee);
    const path = `/api/users/${employee.id}/temporary-password`;
    const first = (await call("POST", path, tokenFor(owner))).body.temporaryPassword;
    const second = (await call("POST", path, tokenFor(owner))).body.temporaryPassword;
    assert.match(second, /^[a-z]+-\d{4}-[a-z]+$/);

    assert.equal((await call("GET", "/api/products", active)).status, 401);
    const login = (password) => call("POST", "/api/auth/login", null, { email: employee.email, password });
    assert.equal((await login("clave-de-prueba")).status, 401);
    assert.equal((await login(first)).status, 401); // vale solo la última
    assert.equal((await login(second)).status, 200);

    assert.equal((await call("POST", `/api/users/${owner.id}/temporary-password`, tokenFor(owner))).status, 400); // la propia no
    assert.equal((await call("POST", "/api/users/999/temporary-password", tokenFor(owner))).status, 404);
});

test("el dueño reactiva una cuenta dada de baja", async () => {
    await call("DELETE", `/api/users/${employee.id}`, tokenFor(owner));
    assert.equal((await call("GET", "/api/products", tokenFor(employee))).status, 401);
    assert.equal((await call("POST", `/api/users/${employee.id}/reactivate`, tokenFor(owner))).body.active, true);
    assert.equal((await call("GET", "/api/products", tokenFor(employee))).status, 200);
});

test("el dueño da de baja a un empleado y su pase deja de servir al instante", async () => {
    const active = tokenFor(employee);
    assert.equal((await call("GET", "/api/products", active)).status, 200);

    const removed = await call("DELETE", `/api/users/${employee.id}`, tokenFor(owner));
    assert.equal(removed.status, 200);
    assert.equal("passwordHash" in removed.body, false);
    assert.equal((await call("GET", "/api/products", active)).status, 401);
    const login = await call("POST", "/api/auth/login", null, { email: employee.email, password: "clave-de-prueba" });
    assert.equal(login.status, 401);

    const { body: users } = await call("GET", "/api/users", tokenFor(owner));
    assert.deepEqual(users.map((u) => [u.name, u.active]), [["Persona A", true], ["Persona B", false]]);
    assert.equal(users.some((u) => "passwordHash" in u), false);
});

test("nadie puede desactivar su propia cuenta", async () => {
    assert.equal((await call("DELETE", `/api/users/${owner.id}`, tokenFor(owner))).status, 400);
    assert.equal((await call("GET", "/api/users", tokenFor(owner))).status, 200); // sigue entrando
    assert.equal((await call("DELETE", "/api/users/999", tokenFor(owner))).status, 404);
});

test("el límite de descuento usa el rol del pase, no lo que manda la persona", async () => {
    const product = await prisma.product.create({ data: {
        sku: "TEST-1", brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 50000, salePrice: 80000, stock: 5,
    } });
    const sale = { paymentMethod: "EFECTIVO", discount: 20000, items: [{ productId: product.id, quantity: 1 }], role: "DUENO" };
    assert.equal((await call("POST", "/api/sales", tokenFor(employee), sale)).status, 403);
    assert.equal((await call("POST", "/api/sales", tokenFor(owner), sale)).status, 201);
    // fracciones de centavo no
    assert.equal((await call("POST", "/api/sales", tokenFor(owner), { ...sale, discount: 0.005 })).status, 400);
    assert.equal((await call("POST", "/api/sales", tokenFor(owner), { ...sale, discount: 8000.01 })).status, 201);
});

test("cada venta y movimiento guarda a la persona del pase, aunque manden otro userId", async () => {
    const asOwner = (method, path, body) => call(method, path, tokenFor(owner), body);
    const { body: product } = await asOwner("POST", "/api/products", {
        sku: "TEST-1", brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 50000, salePrice: 80000, stock: 5,
    });
    const path = `/api/products/${product.id}`;
    await asOwner("POST", `${path}/ingresses`, { quantity: 1, unitCost: 50000 });
    await asOwner("POST", `${path}/adjustments`, { quantity: -1, reason: "Rotura" });
    await asOwner("PATCH", path, { costPrice: 51000 });

    const sold = await call("POST", "/api/sales", tokenFor(employee), {
        paymentMethod: "EFECTIVO", items: [{ productId: product.id, quantity: 1 }], userId: owner.id,
    });
    assert.equal(sold.status, 201);
    assert.equal((await asOwner("POST", `/api/sales/${sold.body.id}/cancel`)).status, 200);

    const { body: movements } = await asOwner("GET", `${path}/movements`);
    assert.deepEqual(movements.map((m) => `${m.type} ${m.quantity} ${m.user.name}`).sort(), [
        "AJUSTE -1 Persona A", "AJUSTE 0 Persona A", "ANULACION 1 Persona A",
        "INGRESO 1 Persona A", "INGRESO 5 Persona A", "VENTA -1 Persona B",
    ]);

    const { body: sale } = await asOwner("GET", `/api/sales/${sold.body.id}`);
    assert.deepEqual(sale.user, { id: employee.id, name: "Persona B" });
    assert.deepEqual(sale.stockMovements[0].user, { id: owner.id, name: "Persona A" }); // quién anuló
    assert.equal((await asOwner("GET", "/api/sales")).body[0].user.name, "Persona B");
});

test("el empleado no recibe costos en ninguna ruta, y la venta los guarda igual", async () => {
    const product = await prisma.product.create({ data: {
        sku: "TEST-1", brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 51234, salePrice: 80000, stock: 5,
    } });
    const customer = await prisma.customer.create({ data: { name: "Cliente" } });
    const bodies = {
        "POST /api/sales": { customerId: customer.id, paymentMethod: "EFECTIVO", items: [{ productId: product.id, quantity: 1 }] },
        "POST /api/customers": { name: "Otro cliente" },
        "PATCH /api/customers/1": { phone: "123" },
    };
    await call("POST", "/api/sales", tokenFor(owner), bodies["POST /api/sales"]); // para que /sales/1 exista

    for (const [method, path] of EVERYONE) {
        const res = await call(method, path, tokenFor(employee), bodies[`${method} ${path}`]);
        assert.ok(res.status < 300, `${method} ${path} ${res.status}`);
        assert.doesNotMatch(JSON.stringify(res.body), /cost|51234/i, `${method} ${path}`);
    }

    // lo demás llega igual, el dueño ve todo y la venta del empleado guardó el costo
    const asEmployee = (await call("GET", "/api/products/1", tokenFor(employee))).body;
    const { costPrice, ...rest } = (await call("GET", "/api/products/1", tokenFor(owner))).body;
    assert.equal(costPrice, "51234");
    assert.deepEqual(asEmployee, rest);
    assert.equal((await call("GET", "/api/sales/2", tokenFor(owner))).body.items[0].unitCost, "51234");
});

test("el Excel se descarga como archivo", async () => {
    const res = await fetch(`http://localhost:${server.address().port}/api/reports/sales/excel`, {
        headers: { Authorization: `Bearer ${tokenFor(owner)}` },
    });
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type"), /spreadsheetml/);
    assert.equal(res.headers.get("content-disposition"), 'attachment; filename="ventas.xlsx"');
});
