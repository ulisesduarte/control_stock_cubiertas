import { test } from "node:test";
import assert from "node:assert/strict";
import { addToCart, saleTotals } from "../src/cart.js";

const a = { id: 1, salePrice: "80000.10", stock: 2 };
const b = { id: 2, salePrice: "0.20", stock: 9 };

test("el total resta el descuento y no arrastra errores de centavos", () => {
    const cart = [{ product: a, quantity: "1" }, { product: b, quantity: "3" }];
    assert.deepEqual(saleTotals(cart, "", true), { subtotal: 80000.7, discount: 0, maxDiscount: 80000.7, total: 80000.7 });
    assert.deepEqual(saleTotals(cart, "8.000,07", false), { subtotal: 80000.7, discount: 8000.07, maxDiscount: 8000.07, total: 72000.63 });
    assert.equal(saleTotals([{ product: a, quantity: "" }], "abc", true).total, 0);
});

test("agregar dos veces la misma cubierta suma cantidad sin pasarse del stock", () => {
    let cart = addToCart(addToCart([], a), b);
    cart = addToCart(addToCart(cart, a), a);
    assert.deepEqual(cart.map((item) => [item.product.id, item.quantity]), [[1, 2], [2, 1]]);
});
