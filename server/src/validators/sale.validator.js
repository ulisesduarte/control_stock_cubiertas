import { z } from "zod";

const saleItemSchema = z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().positive(),
});

export const createSaleSchema = z.object({
    customerId: z.number().int().positive().nullish(),
    paymentMethod: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
    // la base guarda 2 decimales: con más, el total y el descuento no cerrarían por un centavo
    discount: z.number().nonnegative().multipleOf(0.01, { message: "Hasta 2 decimales" }).default(0),
    notes: z.string().trim().min(1).nullish(),
    items: z
    .array(saleItemSchema)
    .min(1, { message: "La venta debe tener al menos un ítem" }),
});

// período para listar ventas y para los reportes: fechas opcionales en formato AAAA-MM-DD (ej: 2026-12-19)
export const dateRangeSchema = z.object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
}).refine(({ from, to }) => !from || !to || from <= to, {
    message: "La fecha desde no puede ser posterior a la fecha hasta",
    path: ["from"],
});

// reporte por año, mes o semana, y su Excel
export const periodsSchema = dateRangeSchema.safeExtend({
    group: z.enum(["year", "month", "week"]).default("month"),
});

// ranking de ventas
export const rankingSchema = dateRangeSchema.safeExtend({
    by: z.enum(["product", "brand", "paymentMethod", "customerType"]).default("product"),
});
