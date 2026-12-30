import prisma from "../config/prisma.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { dateRange, localDay } from "./sale.service.js";

// shortcut: suma en memoria, alcanza para las ventas de un local; pasar la cuenta a SQL si se vuelve lenta
const findSales = (range) =>
    prisma.sale.findMany({
        where: { status: "COMPLETADA", date: dateRange(range) },
        select: { date: true, total: true, discount: true, items: { select: { quantity: true, unitCost: true } } },
    });

// cuánto se cobró, cuánto costaron esas cubiertas y cuánto quedó (sin descontar gastos)
const totals = (sales) => {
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

export const getSummary = async (range) => totals(await findSales(range));

// primer día del mes, o lunes de la semana, al que pertenece un día
const periodStart = (day, group) => {
    if (group === "month") return `${day.slice(0, 7)}-01`;
    const date = new Date(day);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); // getUTCDay: 0 es domingo
    return date.toISOString().slice(0, 10);
};

const nextStart = (start, group) => {
    const date = new Date(start);
    if (group === "month") date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCDate(date.getUTCDate() + 7);
    return date.toISOString().slice(0, 10);
};

// los totales de cada mes o semana, del más viejo al más nuevo
export const listPeriods = async ({ group, ...range }) => {
    const byStart = Map.groupBy(await findSales(range), (sale) => periodStart(localDay(sale.date), group));
    const starts = [...byStart.keys()].sort();

    const periods = [];
    // avanza de a uno, así los períodos sin ventas del medio salen en cero
    for (let start = starts[0]; start <= starts.at(-1); start = nextStart(start, group)) {
        periods.push({ start, ...totals(byStart.get(start) ?? []) });
    }
    return periods;
};
