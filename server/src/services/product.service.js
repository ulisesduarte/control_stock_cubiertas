import prisma from "../config/prisma.js";
import { AppError } from "../utils/AppError.js"; 


//listar todos los productos activos
export const listProducts = async() => {
    return prisma.product.findMany(
        {
            where: { active: true},
            orderBy: [ { brand: "asc"}, {model:"asc"}]
        }
    );
}

//crear un producto
export const createProduct = async(data, user) => {
    // la misma cubierta dos veces partiría el stock en dos; las desactivadas no cuentan, porque no se pueden volver a activar
    const { brand, model, width, aspectRatio, rimSize } = data;
    const repeated = await prisma.product.findFirst({
        where: {
            active: true, width, aspectRatio, rimSize,
            brand: { equals: brand, mode: "insensitive" },
            model: { equals: model, mode: "insensitive" },
        },
    });
    if(repeated){
        throw new AppError("Esa cubierta ya está cargada. Buscala en la lista y sumale stock.", 409);
    }

    //devuelve el producto creado y si el stock es mayor a 0, crea un movimiento de stock inicial
    return prisma.product.create({
        data: {
            ...data,
            stockMovements: data.stock > 0
                ? {
                    create: {
                        type: "INGRESO",
                        quantity: data.stock,
                        unitCost: data.costPrice,
                        reason: "Stock inicial",
                        userId: user.id,
                    },
                }
        // si el stock es 0, no crea un movimiento de stock
        : undefined
        }
    })
}

// conseguir un producto por id, si no existe lanza un error 404
export const getProductById = async(id) => {
    const product = await prisma.product.findUnique({ where: {id}});
    if(!product){
        throw new AppError("Producto no encontrado", 404);
    }
    return product;
}

// editar un producto; si cambia el costo, queda registrado en el historial de stock
export const updateProduct = async(id, data, user) => {
    return prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Product" WHERE id = ${id} FOR UPDATE`;
        const before = await tx.product.findUnique({ where: {id} });
        if(!before){
            throw new AppError("Producto no encontrado", 404);
        }

        const product = await tx.product.update({ where: {id}, data});

        // movimiento de cantidad 0: no cambia el stock, solo deja asentado cuándo y de cuánto a cuánto cambió el costo
        if(!before.costPrice.equals(product.costPrice)){
            await tx.stockMovement.create({
                data: {
                    productId: id,
                    type: "AJUSTE",
                    quantity: 0,
                    unitCost: product.costPrice,
                    reason: `Cambio de costo: ${before.costPrice} → ${product.costPrice}`,
                    userId: user.id,
                },
            });
        }
        return product;
    });
}

export const deactiveProduct = async(id) => {
    return prisma.product.update({ where: {id}, data: {active: false}});
}

