import prisma from "../config/prisma.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { dateRange } from "./sale.service.js";

// resumen de un período: cuánto se cobró, cuánto costaron esas cubiertas y cuánto quedó (sin descontar gastos)
// shortcut: suma en memoria, alcanza para las ventas de un local; pasar la cuenta a SQL si se vuelve lenta
export const getSummary = async ({ from, to }) => {
    const sales = await prisma.sale.findMany({
        where: { status: "COMPLETADA", date: dateRange({ from, to }) },
        select: { total: true, discount: true, items: { select: { quantity: true, unitCost: true } } },
    });

    let units = 0;
    let revenue = new Prisma.Decimal(0);
    let discounts = new Prisma.Decimal(0);
    let cost = new Prisma.Decimal(0);
    for (const sale of sales) {
        revenue = revenue.plus(sale.total); // el total ya tiene restado el descuento
        discounts = discounts.plus(sale.discount);
        for (const item of sale.items) {
            units += item.quantity;
            cost = cost.plus(item.unitCost.times(item.quantity)); // el costo que tenía al venderse, no el de hoy
        }
    }

    return { sales: sales.length, units, revenue, discounts, cost, profit: revenue.minus(cost) };
};
