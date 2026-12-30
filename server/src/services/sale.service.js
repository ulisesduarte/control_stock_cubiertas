import prisma from "../config/prisma.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { AppError } from "../utils/AppError.js";
import { weightedCost } from "./stock.service.js";

// descuento máximo que puede hacer un empleado, en % del subtotal
const EMPLOYEE_MAX_DISCOUNT = 10; // la pantalla avisa con el mismo número: client/src/cart.js

// user es quien vende, sale del pase y no de lo que manda la persona
export const createSale = async (data, user) => {
    const quantities = new Map();
    for (const item of data.items) {
        const current = quantities.get(item.productId) ?? 0;
        quantities.set(item.productId, current + item.quantity);
    }
    const productIds = [...quantities.keys()].sort((a, b) => a - b);

    return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
        SELECT id FROM "Product"
        WHERE id IN (${Prisma.join(productIds)})
        ORDER BY id
        FOR UPDATE`;

        const products = await tx.product.findMany({
            where: { id: { in: productIds } },
        });
        const productById = new Map(products.map((p) => [p.id, p]));

        for (const productId of productIds) {
            const product = productById.get(productId);
            const quantity = quantities.get(productId);

            if (!product) {
                throw new AppError(`Producto ${productId} no encontrado`, 404);
            }
            if (!product.active) {
                throw new AppError(
                    `El producto ${product.brand} ${product.model} está desactivado`,
                    409
                );
            }
            if (product.stock < quantity) {
                throw new AppError(
                    `Stock insuficiente para ${product.brand} ${product.model}: ` +
                    `disponible ${product.stock}, pedido ${quantity}`,
                    409
                );
            }
        }

        if (data.customerId) {
            const customer = await tx.customer.findUnique({
                where: { id: data.customerId },
            });
            if (!customer) {
                throw new AppError("Cliente no encontrado", 404);
            }
            if (!customer.active) {
                throw new AppError("El cliente está desactivado", 409);
            }
        }

        let subtotal = new Prisma.Decimal(0);
        for (const productId of productIds) {
            const product = productById.get(productId);
            const quantity = quantities.get(productId);
            subtotal = subtotal.plus(product.salePrice.times(quantity));
        }

        const discount = new Prisma.Decimal(data.discount);
        if (discount.greaterThan(subtotal)) {
            throw new AppError("El descuento no puede superar el subtotal", 400);
        }
        // sin este límite, un empleado podría vender a $0 aunque no pueda cambiar precios
        if (user.role !== "DUENO" && discount.greaterThan(subtotal.times(EMPLOYEE_MAX_DISCOUNT).div(100))) {
            throw new AppError(`Un empleado puede descontar hasta el ${EMPLOYEE_MAX_DISCOUNT} %`, 403);
        }
        const total = subtotal.minus(discount).toDecimalPlaces(2);

        const sale = await tx.sale.create({
            data: {
                customerId: data.customerId ?? null,
                userId: user.id,
                paymentMethod: data.paymentMethod,
                discount,
                total,
                notes: data.notes ?? null,
                items: {
                    create: productIds.map((productId) => {
                        const product = productById.get(productId);
                        return {
                            productId,
                            quantity: quantities.get(productId),
                            unitPrice: product.salePrice,
                            unitCost: product.costPrice,
                        };
                    }),
                },
            },
            include: { items: true },
        });

        for (const productId of productIds) {
            const quantity = quantities.get(productId);

            await tx.product.update({
                where: { id: productId },
                data: { stock: { decrement: quantity } },
            });

            await tx.stockMovement.create({
                data: {
                    productId,
                    type: "VENTA",
                    quantity: -quantity,
                    unitCost: productById.get(productId).costPrice,
                    saleId: sale.id,
                    userId: user.id,
                },
            });
        }

        return sale;
    });
};

// shortcut: Argentina usa UTC-3 fijo (sin horario de verano); si vuelve el horario de verano, usar una librería de zonas horarias
const AR_OFFSET = "-03:00";

// filtro de Prisma entre dos días (hora argentina); sin fechas no filtra nada
export const dateRange = ({ from, to }) => {
    const date = {};
    if (from) date.gte = new Date(`${from}T00:00:00.000${AR_OFFSET}`); // desde el inicio de ese día
    if (to) date.lte = new Date(`${to}T23:59:59.999${AR_OFFSET}`);     // hasta el final de ese día
    return date;
};

// día en Argentina de una fecha guardada en UTC (AAAA-MM-DD, que es el formato de fechas de Suecia)
export const localDay = (date) => date.toLocaleDateString("sv-SE", { timeZone: AR_OFFSET });

// la misma fecha corrida a hora argentina, para el Excel: sus celdas no tienen zona horaria
export const localTime = (date) => new Date(`${date.toLocaleString("sv-SE", { timeZone: AR_OFFSET })}Z`);

// listar ventas, de la más nueva a la más vieja, opcionalmente entre dos fechas
// shortcut: sin paginación, alcanza mientras el volumen sea de un local; paginar si la lista se vuelve lenta
export const listSales = async ({ from, to }) => {
    return prisma.sale.findMany({
        where: { date: dateRange({ from, to }) },
        orderBy: { date: "desc" },
        include: {
            customer: { select: { id: true, name: true } },
            user: { select: { id: true, name: true } },
            _count: { select: { items: true } },
        },
    });
};

// ver una venta con sus ítems, el producto de cada ítem, el cliente, quién vendió y, si se anuló, quién y cuándo
export const getSaleById = async (id) => {
    const sale = await prisma.sale.findUnique({
        where: { id },
        include: {
            customer: true,
            user: { select: { id: true, name: true } },
            // hay una ANULACION por producto y todas son de la misma persona: alcanza con una
            stockMovements: {
                where: { type: "ANULACION" },
                take: 1,
                select: { type: true, createdAt: true, user: { select: { id: true, name: true } } },
            },
            items: {
                include: {
                    product: {
                        select: { sku: true, brand: true, model: true, width: true, aspectRatio: true, rimSize: true },
                    },
                },
            },
        },
    });
    if (!sale) {
        throw new AppError("Venta no encontrada", 404);
    }
    return sale;
};

// anular una venta: devuelve el stock, deja un movimiento ANULACION por producto y marca la venta ANULADA
export const cancelSale = async (id, user) => {
    return prisma.$transaction(async (tx) => {
        // bloquea la venta: si dos personas anulan a la vez, la segunda espera y después ve que ya está ANULADA
        await tx.$queryRaw`SELECT id FROM "Sale" WHERE id = ${id} FOR UPDATE`;

        const sale = await tx.sale.findUnique({ where: { id }, include: { items: true } });
        if (!sale) {
            throw new AppError("Venta no encontrada", 404);
        }
        if (sale.status === "ANULADA") {
            throw new AppError("La venta ya está anulada", 409);
        }

        // bloquea los productos en orden de id, igual que createSale, para que no se traben entre sí
        const productIds = sale.items.map((item) => item.productId).sort((a, b) => a - b);
        await tx.$queryRaw`
        SELECT id FROM "Product"
        WHERE id IN (${Prisma.join(productIds)})
        ORDER BY id
        FOR UPDATE`;

        const products = await tx.product.findMany({ where: { id: { in: productIds } } });
        const productById = new Map(products.map((p) => [p.id, p]));

        for (const item of sale.items) {
            const product = productById.get(item.productId);

            // las cubiertas vuelven al stock con el costo que tenían al venderse
            await tx.product.update({
                where: { id: item.productId },
                data: {
                    stock: { increment: item.quantity },
                    costPrice: weightedCost(product, item.quantity, item.unitCost),
                },
            });

            await tx.stockMovement.create({
                data: {
                    productId: item.productId,
                    type: "ANULACION",
                    quantity: item.quantity,
                    unitCost: item.unitCost,
                    saleId: sale.id,
                    userId: user.id,
                },
            });
        }

        return tx.sale.update({
            where: { id },
            data: { status: "ANULADA" },
            include: { items: true },
        });
    });
};