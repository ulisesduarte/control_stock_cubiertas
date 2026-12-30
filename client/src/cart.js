import { parseMoney } from "./format.js";

// el mismo límite que controla el servidor (EMPLOYEE_MAX_DISCOUNT); acá solo sirve para avisar antes
const EMPLOYEE_MAX_DISCOUNT = 10;

// se suma en centavos, que son números enteros: con decimales, 0.1 + 0.2 da 0.30000000000000004
const cents = (value) => Math.round(value * 100);

export const saleTotals = (cart, discountText, isOwner) => {
    const subtotal = cart.reduce((sum, { product, quantity }) => sum + cents(product.salePrice) * quantity, 0);
    const discount = cents(parseMoney(discountText)) || 0; // mientras se escribe puede no ser un número
    const maxDiscount = isOwner ? subtotal : Math.floor(subtotal * EMPLOYEE_MAX_DISCOUNT / 100);
    return { subtotal: subtotal / 100, discount: discount / 100, maxDiscount: maxDiscount / 100, total: (subtotal - discount) / 100 };
};

// si la cubierta ya estaba en la venta suma una más, sin pasarse del stock
export const addToCart = (cart, product) =>
    cart.some((item) => item.product.id === product.id)
        ? cart.map((item) => item.product.id === product.id ? { product, quantity: Math.min(Number(item.quantity) + 1, product.stock) } : item)
        : [...cart, { product, quantity: 1 }];
