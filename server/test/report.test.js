import "../scripts/assert-test-db.js";
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { strFromU8, unzipSync } from "fflate";
import prisma from "../src/config/prisma.js";
import { createProduct, updateProduct } from "../src/services/product.service.js";
import { createSale, cancelSale } from "../src/services/sale.service.js";
import { getSummary, getRanking, listPeriods, listSoldItems } from "../src/services/report.service.js";
import { buildSalesExcel } from "../src/services/excel.service.js";
import { dateRangeSchema, periodsSchema, rankingSchema } from "../src/validators/sale.validator.js";

let owner;
let product;

beforeEach(async () => {
    await prisma.$executeRaw`TRUNCATE "StockMovement", "SaleItem", "Sale", "Customer", "Product", "User" RESTART IDENTITY CASCADE`;
    owner = await prisma.user.create({ data: { name: "Persona A", email: "a@prueba.test", passwordHash: "-", role: "DUENO" } });
    product = await createProduct({
        sku: "TEST-1", brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 50000, salePrice: 80000, stock: 20,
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

const periods = async (query) =>
    (await listPeriods(periodsSchema.parse(query))).map((p) => [p.start, p.sales, p.profit.toString()]);

test("mes a mes: hora argentina, cambio de año y un mes sin ventas en cero", async () => {
    await sellOn("2026-11-30T23:59:59-03:00", 1); // en UTC ya es diciembre
    await sellOn("2027-01-01T00:00:00-03:00", 1);
    await sellOn("2027-01-31T23:59:59-03:00", 2); // en UTC ya es febrero

    assert.deepEqual(await periods({}), [["2026-11-01", 1, "30000"], ["2026-12-01", 0, "0"], ["2027-01-01", 2, "90000"]]);
    assert.deepEqual(await periods({ from: "2028-01-01" }), []);
});

test("semana a semana: de lunes a domingo", async () => {
    await sellOn("2026-12-27T23:59:59-03:00", 1); // domingo
    await sellOn("2026-12-28T00:00:00-03:00", 1); // lunes
    await sellOn("2027-01-03T23:59:59-03:00", 1); // domingo de esa misma semana, ya en otro año
    await sellOn("2027-01-11T12:00:00-03:00", 1); // deja una semana vacía en el medio

    assert.deepEqual(await periods({ group: "week" }), [
        ["2026-12-21", 1, "30000"], ["2026-12-28", 2, "60000"], ["2027-01-04", 0, "0"], ["2027-01-11", 1, "30000"],
    ]);
});

test("el reporte por períodos valida la agrupación y las fechas", () => {
    assert.equal(periodsSchema.safeParse({ group: "day" }).success, false);
    assert.equal(periodsSchema.safeParse({ from: "2026-03-31", to: "2026-03-01" }).success, false);
});

test("rankings: agrupan bien, reparten el descuento y suman lo mismo que el resumen", async () => {
    const other = (sku, brand, salePrice) => createProduct({
        sku, brand, model: "Otro", width: 185, aspectRatio: 65, rimSize: 15,
        type: "AUTO", costPrice: 10000, salePrice, stock: 20,
    }, owner);
    const sameBrand = await other("TEST-2", "MARCA", 40000); // misma marca escrita distinto
    const free = await other("TEST-3", "Otra  Marca", 0); // regalo: no tiene que romper la cuenta
    const customer = await prisma.customer.create({ data: { name: "Cliente", type: "GOMERIA" } });
    const sell = (paymentMethod, discount, items, customerId) =>
        createSale({ paymentMethod, discount, customerId, items: items.map(([p, quantity]) => ({ productId: p.id, quantity })) }, owner);

    // 80.000 + 40.000 con 10.000 de descuento: a la primera le tocan 6.666,67 y a la otra 3.333,33
    await sell("EFECTIVO", 10000, [[product, 1], [sameBrand, 1]], customer.id);
    await sell("TARJETA", 0, [[sameBrand, 2], [free, 1]]);
    const cancelled = await sell("TRANSFERENCIA", 0, [[product, 9]]);
    await cancelSale(cancelled.id, owner);

    const ranking = async (by) => JSON.parse(JSON.stringify(await getRanking(rankingSchema.parse({ by }))));
    const short = (rows) => rows.map((r) => [r.name, r.sales, r.units, r.revenue, r.profit]);

    assert.deepEqual(short(await ranking("product")), [
        ["MARCA Otro 185/65 R15 (TEST-2)", 2, 3, "116666.67", "86666.67"],
        ["Marca Modelo 205/55 R16 (TEST-1)", 1, 1, "73333.33", "23333.33"],
        ["Otra  Marca Otro 185/65 R15 (TEST-3)", 1, 1, "0", "-10000"],
    ]);
    assert.deepEqual(short(await ranking("brand")), [["MARCA", 2, 4, "190000", "110000"], ["OTRA MARCA", 1, 1, "0", "-10000"]]);
    assert.deepEqual(short(await ranking("paymentMethod")), [["TARJETA", 1, 3, "80000", "50000"], ["EFECTIVO", 1, 2, "110000", "50000"]]);
    assert.deepEqual(short(await ranking("customerType")), [["Cliente sin datos", 1, 3, "80000", "50000"], ["GOMERIA", 1, 2, "110000", "50000"]]);

    const { profit, revenue, units } = await getSummary({});
    for (const by of ["product", "brand", "paymentMethod", "customerType"]) {
        const rows = await getRanking({ by });
        assert.equal(rows.reduce((sum, r) => sum + Number(r.profit), 0).toFixed(2), profit.toFixed(2), by);
        assert.equal(rows.reduce((sum, r) => sum + Number(r.revenue), 0).toFixed(2), revenue.toFixed(2), by);
        assert.equal(rows.reduce((sum, r) => sum + r.units, 0), units, by);
    }
    assert.equal(rankingSchema.safeParse({ by: "constructor" }).success, false);
});

test("año a año: el 31 de diciembre a la noche sigue siendo de ese año", async () => {
    await sellOn("2026-12-31T23:59:59-03:00", 1); // en UTC ya es 2027
    await sellOn("2028-01-01T00:00:00-03:00", 1);
    assert.deepEqual(await periods({ group: "year" }), [["2026-01-01", 1, "30000"], ["2027-01-01", 0, "0"], ["2028-01-01", 1, "30000"]]);
});

// un .xlsx es un zip con archivos XML: devuelve el valor de cada celda de una hoja, fila por fila
const readSheet = (file, number) => {
    const files = unzipSync(file);
    const texts = [...strFromU8(files["xl/sharedStrings.xml"]).matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map((m) => m[1]);
    return [...strFromU8(files[`xl/worksheets/sheet${number}.xml`]).matchAll(/<row.*?<\/row>/gs)].map(([row]) =>
        [...row.matchAll(/<c ([^>]*)><v>(.*?)<\/v>/gs)].map(([, attributes, value]) =>
            attributes.includes('t="s"') ? texts[value] : Number(value)));
};

test("la planilla y el Excel muestran lo mismo, con importes como números y hora argentina", async () => {
    const second = await createProduct({
        sku: "TEST-2", brand: "Marca", model: "Otro", width: 185, aspectRatio: 65, rimSize: 15,
        type: "AUTO", costPrice: 10000, salePrice: 40000, stock: 20,
    }, owner);
    const customer = await prisma.customer.create({ data: { name: "=1+1" } }); // tiene que quedar como texto, no como fórmula
    const sale = await createSale({
        customerId: customer.id, paymentMethod: "TARJETA", discount: 10000,
        items: [{ productId: product.id, quantity: 1 }, { productId: second.id, quantity: 1 }],
    }, owner);
    await prisma.sale.update({ where: { id: sale.id }, data: { date: new Date("2026-12-31T18:00:00-03:00") } });
    const old = await sellOn("2026-11-30T12:00:00-03:00", 1);
    await prisma.sale.update({ where: { id: old.id }, data: { userId: null } });
    const cancelled = await sellOn("2026-12-10T12:00:00-03:00", 1);
    await cancelSale(cancelled.id, owner);

    const items = JSON.parse(JSON.stringify(await listSoldItems({})));
    assert.deepEqual(items.map((i) => [i.saleId, i.customer, i.discount, i.revenue, i.seller, i.cost, i.profit]), [
        [old.id, "Cliente sin datos", "0", "80000", null, "50000", "30000"],
        [sale.id, "=1+1", "6666.67", "73333.33", "Persona A", "50000", "23333.33"],
        [sale.id, "=1+1", "3333.33", "36666.67", "Persona A", "10000", "26666.67"],
    ]);

    const file = await buildSalesExcel(periodsSchema.parse({ from: "2026-12-01", to: "2026-12-31" }));
    const [headers, ...rows] = readSheet(file, 1);
    assert.equal(headers.length, 12);
    assert.deepEqual(rows, [
        [sale.id, 46387.75, "=1+1", "Marca Modelo 205/55 R16 (TEST-1)", 1, 80000, 6666.67, 73333.33, "TARJETA", "Persona A", 50000, 23333.33],
        [sale.id, 46387.75, "=1+1", "Marca Otro 185/65 R15 (TEST-2)", 1, 40000, 3333.33, 36666.67, "TARJETA", "Persona A", 10000, 26666.67],
    ]); // 46387,75 es el 31/12/2026 a las 18:00: Excel cuenta días desde 1900
    assert.deepEqual(readSheet(file, 2).slice(1), [
        [46357, 1, 2, 10000, 110000, 60000, 50000], ["Total", 1, 2, 10000, 110000, 60000, 50000],
    ]);
    assert.equal(readSheet(await buildSalesExcel(periodsSchema.parse({ from: "2030-01-01" })), 1).length, 1); // sin ventas: solo títulos
});
