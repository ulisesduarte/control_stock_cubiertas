import "../scripts/assert-test-db.js";
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import prisma from "../src/config/prisma.js";
import { createProduct, updateProduct } from "../src/services/product.service.js";
import { createSale, cancelSale } from "../src/services/sale.service.js";
import { getSummary } from "../src/services/report.service.js";
import { dateRangeSchema } from "../src/validators/sale.validator.js";

let owner;
let product;

beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "StockMovement", "SaleItem", "Sale", "Customer", "Product", "User" RESTART IDENTITY CASCADE`;
    owner = await prisma.user.create({ data: { name: "Persona A", email: "a@prueba.test", passwordHash: "-", role: "DUENO" } });
    product = await createProduct({
        sku: "TEST-1", brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 50000, salePrice: 80000, stock: 20, minStock: 0,
    }, owner);
});

after(() => prisma.$disconnect());

// vende y pone la fecha que necesita el test
const sellOn = async (date, quantity, discount = 0) => {
    const sale = await createSale({ paymentMethod: "EFECTIVO", discount, items: [{ productId: product.id, quantity }] }, owner);
    return prisma.sale.update({ where: { id: sale.id }, data: { date: new Date(date) } });
};
const summary = async (range) => JSON.parse(JSON.stringify(await getSummary(range)));

test("la ganancia usa el costo del momento de la venta y no cuenta las anuladas", async () => {
    await sellOn("2026-03-10T12:00:00-03:00", 1, 5000); // cobra 75.000, costó 50.000
    await sellOn("2026-03-11T12:00:00-03:00", 2); // cobra 160.000, costó 100.000
    const cancelled = await sellOn("2026-03-12T12:00:00-03:00", 4);
    await cancelSale(cancelled.id, owner);
    await updateProduct(product.id, { costPrice: 70000, salePrice: 99000 }, owner); // no cambia lo ya vendido

    assert.deepEqual(await summary({ from: "2026-03-01", to: "2026-03-31" }), {
        sales: 2, units: 3, revenue: "235000", discounts: "5000", cost: "150000", profit: "85000",
    });
});

test("el período se corta con la hora argentina", async () => {
    await sellOn("2026-03-01T00:00:00-03:00", 1); // primer instante de marzo
    await sellOn("2026-03-31T23:59:59-03:00", 1); // en UTC ya es 1 de abril
    await sellOn("2026-02-28T23:59:59-03:00", 1); // en UTC ya es 1 de marzo
    await sellOn("2026-04-01T00:00:00-03:00", 1);

    assert.equal((await summary({ from: "2026-03-01", to: "2026-03-31" })).sales, 2);
    assert.equal((await summary({})).sales, 4); // sin fechas, todo
});

test("vender por debajo del costo da pérdida, y un período sin ventas da cero", async () => {
    await sellOn("2026-03-10T12:00:00-03:00", 1, 40000);
    assert.equal((await summary({ from: "2026-03-10", to: "2026-03-10" })).profit, "-10000");
    assert.deepEqual(await summary({ from: "2026-05-01", to: "2026-05-31" }), {
        sales: 0, units: 0, revenue: "0", discounts: "0", cost: "0", profit: "0",
    });
});

test("fechas al revés se rechazan, para no mostrar un cero engañoso", () => {
    assert.equal(dateRangeSchema.safeParse({ from: "2026-03-31", to: "2026-03-01" }).success, false);
    assert.equal(dateRangeSchema.safeParse({ from: "2026-03-01", to: "2026-03-01" }).success, true);
});
