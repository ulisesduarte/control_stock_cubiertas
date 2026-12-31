import "../scripts/assert-test-db.js";
import { test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import prisma from "../src/config/prisma.js";
import { createProduct, deactiveProduct } from "../src/services/product.service.js";

beforeEach(() => prisma.$executeRaw`TRUNCATE "StockMovement", "SaleItem", "Sale", "Customer", "Product", "User" RESTART IDENTITY CASCADE`);
after(() => prisma.$disconnect());

test("no deja cargar dos veces la misma cubierta, salvo que la otra esté desactivada", async () => {
    const tire = {
        brand: "Marca", model: "Modelo", width: 205, aspectRatio: 55, rimSize: 16,
        type: "AUTO", costPrice: 50000, salePrice: 80000, stock: 0,
    };
    const first = await createProduct(tire);
    await assert.rejects(createProduct({ ...tire, brand: "MARCA", model: "modelo" }), { status: 409 });
    await createProduct({ ...tire, rimSize: 17 }); // otra medida es otra cubierta
    await deactiveProduct(first.id);
    await createProduct(tire);
    assert.equal(await prisma.product.count(), 3);
});
