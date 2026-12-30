import "../scripts/assert-test-db.js";
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import prisma from "../src/config/prisma.js";
import { createProduct } from "../src/services/product.service.js";
import { registerIngress } from "../src/services/stock.service.js";
import { createSale, cancelSale } from "../src/services/sale.service.js";

let owner;

// cada test arranca con la base vacía, así no depende de lo que dejó otro test
beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "StockMovement", "SaleItem", "Sale", "Customer", "Product", "User" RESTART IDENTITY CASCADE`;
    owner = await prisma.user.create({ data: { name: "Persona A", email: "a@prueba.test", passwordHash: "-", role: "DUENO" } });
});

// cierra la conexión al terminar, si no el proceso queda abierto
after(() => prisma.$disconnect());

const newProduct = (stock, costPrice) =>
    createProduct({
        sku: "TEST-205-55-16", brand: "Marca", model: "Modelo",
        width: 205, aspectRatio: 55, rimSize: 16, type: "AUTO",
        costPrice, salePrice: 80000, stock, minStock: 0,
    }, owner);

const sell = (productId, quantity, discount = 0, role = "DUENO") =>
    createSale({ paymentMethod: "EFECTIVO", discount, items: [{ productId, quantity }] }, { ...owner, role });

const reload = (id) => prisma.product.findUnique({ where: { id } });

// regla de oro: la suma de los movimientos tiene que dar el stock
const movementsSum = async (productId) =>
    (await prisma.stockMovement.aggregate({ where: { productId }, _sum: { quantity: true } }))._sum.quantity;

test("vender descuenta el stock y anular lo devuelve", async () => {
    const product = await newProduct(5, 50000);

    const sale = await sell(product.id, 2);
    assert.equal(sale.total.toString(), "160000"); // 2 × 80.000
    assert.equal((await reload(product.id)).stock, 3);

    const cancelled = await cancelSale(sale.id, owner);
    assert.equal(cancelled.status, "ANULADA");

    const final = await reload(product.id);
    assert.equal(final.stock, 5);
    assert.equal(final.costPrice.toString(), "50000");
    assert.equal(await movementsSum(product.id), 5);

    // anular dos veces la misma venta tiene que fallar
    await assert.rejects(cancelSale(sale.id, owner), { status: 409 });
});

test("anular después de un ingreso a otro precio recalcula el costo promedio", async () => {
    const product = await newProduct(3, 50000);
    const sale = await sell(product.id, 2); // queda 1 a 50.000

    await registerIngress(product.id, { quantity: 1, unitCost: 60000 }, owner);
    // (1 × 50.000 + 1 × 60.000) / 2 = 55.000
    assert.equal((await reload(product.id)).costPrice.toString(), "55000");

    await cancelSale(sale.id, owner);
    // vuelven 2 a 50.000: (2 × 55.000 + 2 × 50.000) / 4 = 52.500
    const final = await reload(product.id);
    assert.equal(final.stock, 4);
    assert.equal(final.costPrice.toString(), "52500");
    assert.equal(await movementsSum(product.id), 4);
});

test("sin stock suficiente la venta se rechaza y no cambia nada", async () => {
    const product = await newProduct(5, 50000);

    await assert.rejects(sell(product.id, 6), { status: 409 });

    assert.equal((await reload(product.id)).stock, 5);
    assert.equal(await prisma.sale.count(), 0);
    assert.equal(await movementsSum(product.id), 5);
});

test("el empleado descuenta hasta el 10 % y el dueño puede más", async () => {
    const product = await newProduct(5, 50000); // se vende a 80.000, el 10 % es 8.000

    const sale = await sell(product.id, 1, 8000, "EMPLEADO");
    assert.equal(sale.total.toString(), "72000");
    await assert.rejects(sell(product.id, 1, 8000.01, "EMPLEADO"), { status: 403 });
    await assert.rejects(sell(product.id, 1, 80000, "EMPLEADO"), { status: 403 });
    assert.equal((await reload(product.id)).stock, 4); // las rechazadas no descontaron nada

    assert.equal((await sell(product.id, 1, 8000.01)).total.toString(), "71999.99");
});
