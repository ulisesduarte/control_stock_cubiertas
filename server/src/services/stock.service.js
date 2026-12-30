import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { getProductById } from "./product.service.js";

//funcion auxiliar para bloquear el producto
const lockProduct = async (tx, productId) => {
    await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${productId} FOR UPDATE`;
}

// costo promedio ponderado: mezcla el costo del stock que ya hay con el de las unidades que entran
export const weightedCost = (product, quantity, unitCost) =>
    product.costPrice
        .times(product.stock)
        .plus(new Prisma.Decimal(unitCost).times(quantity))
        .div(product.stock + quantity)
        .toDecimalPlaces(2);

// historial de movimientos de un producto, del más nuevo al más viejo
// shortcut: sin paginación, alcanza para el volumen de un local; paginar si la lista se vuelve lenta
export const listMovements = async (productId) => {
    await getProductById(productId); // si el producto no existe, corta con 404 en vez de devolver una lista vacía
    return prisma.stockMovement.findMany({
        where: { productId },
        orderBy: { createdAt: "desc" },
        include: { user: { select: { id: true, name: true } } },
    });
};

//registrar el ajuste del stock de un producto
export const registerAdjustment = async (productId, data, user) => {
    return prisma.$transaction(async (tx) => {
    await lockProduct(tx, productId);

    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) {
        throw new AppError("Producto no encontrado", 404);
    }

    const newStock = product.stock + data.quantity;
    if (newStock < 0) {
        throw new AppError("El ajuste dejaría el stock en negativo", 409);
    }

    const movement = await tx.stockMovement.create({
        data: {
        productId,
        type: "AJUSTE",
        quantity: data.quantity,
        reason: data.reason,
        userId: user.id,
    },
    })

    const updated = await tx.product.update({
        where: { id: productId },
        data: { stock: newStock },
    })

    return { product: updated, movement };
    })
}


// registra el ingreso de cada producto y actualiza el stock viejo con el nuevo
export const registerIngress = async (productId, data, user) => {
    return prisma.$transaction(async (tx) => {
    await lockProduct(tx, productId);

    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) {
        throw new AppError("Producto no encontrado", 404);
    }

    const newStock = product.stock + data.quantity;
    const newCost = weightedCost(product, data.quantity, data.unitCost);

    const movement = await tx.stockMovement.create({
        data: {
        productId,
        type: "INGRESO",
        quantity: data.quantity,
        unitCost: data.unitCost,
        reason: data.reason,
        userId: user.id,
        },
    });

    const updated = await tx.product.update({
        where: { id: productId },
        data: { stock: newStock, costPrice: newCost },
    });

    return { product: updated, movement };
    });
};