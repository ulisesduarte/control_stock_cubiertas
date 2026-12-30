import prisma from "../config/prisma.js";
import { Prisma } from "../../generated/prisma/client.ts";
import { dateRange, localDay } from "./sale.service.js";

// shortcut: suma en memoria, alcanza para las ventas de un local; pasar la cuenta a SQL si se vuelve lenta
const findSales = (range) =>
    prisma.sale.findMany({
        where: { status: "COMPLETADA", date: dateRange(range) },
        select: {
            id: true, date: true, total: true, discount: true, paymentMethod: true,
            customer: { select: { name: true, type: true } },
            user: { select: { name: true } },
            items: {
                orderBy: { id: "asc" },
                select: {
                    quantity: true, unitPrice: true, unitCost: true,
                    product: { select: { sku: true, brand: true, model: true, width: true, aspectRatio: true, rimSize: true } },
                },
            },
        },
        orderBy: [{ date: "asc" }, { id: "asc" }],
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

// primer día del año o del mes, o lunes de la semana, al que pertenece un día
const periodStart = (day, group) => {
    if (group === "year") return `${day.slice(0, 4)}-01-01`;
    if (group === "month") return `${day.slice(0, 7)}-01`;
    const date = new Date(day);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7)); // getUTCDay: 0 es domingo
    return date.toISOString().slice(0, 10);
};

const nextStart = (start, group) => {
    const date = new Date(start);
    if (group === "year") date.setUTCFullYear(date.getUTCFullYear() + 1);
    else if (group === "month") date.setUTCMonth(date.getUTCMonth() + 1);
    else date.setUTCDate(date.getUTCDate() + 7);
    return date.toISOString().slice(0, 10);
};

// los totales de cada año, mes o semana, del más viejo al más nuevo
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

const NO_CUSTOMER = "Cliente sin datos";
const productName = (p) => `${p.brand} ${p.model} ${p.width}/${p.aspectRatio} R${p.rimSize} (${p.sku})`;

// cuánto se cobró por cada ítem. El descuento es de toda la venta: se reparte en proporción al precio.
// se va restando lo ya repartido, así el último se lleva el resto y no se pierde ningún centavo
const splitDiscount = (sale) => {
    const zero = new Prisma.Decimal(0);
    let pendingTotal = sale.total;
    let pendingPrice = sale.items.reduce((sum, item) => sum.plus(item.unitPrice.times(item.quantity)), zero);

    return sale.items.map((item) => {
        const price = item.unitPrice.times(item.quantity);
        const revenue = price.isZero() ? zero : price.times(pendingTotal).div(pendingPrice).toDecimalPlaces(2);
        pendingTotal = pendingTotal.minus(revenue);
        pendingPrice = pendingPrice.minus(price);
        return { ...item, discount: price.minus(revenue), revenue, cost: item.unitCost.times(item.quantity) };
    });
};

// la planilla del dueño: una fila por cubierta vendida, de la más vieja a la más nueva
export const listSoldItems = async (range) =>
    (await findSales(range)).flatMap((sale) =>
        splitDiscount(sale).map((item) => ({
            saleId: sale.id,
            date: sale.date,
            customer: sale.customer?.name ?? NO_CUSTOMER,
            product: productName(item.product),
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: item.discount,
            revenue: item.revenue,
            paymentMethod: sale.paymentMethod,
            seller: sale.user?.name ?? null, // las ventas viejas no lo tienen
            cost: item.cost,
            profit: item.revenue.minus(item.cost),
        })));

// nombre del grupo al que va cada ítem vendido, según el ranking
const RANKINGS = {
    product: (sale, { product }) => productName(product),
    // la marca es texto libre: así "Pirelli" y "pirelli" cuentan juntas, aunque tengan espacios de más en el medio
    brand: (sale, { product }) => product.brand.replace(/\s+/g, " ").toUpperCase(),
    paymentMethod: (sale) => sale.paymentMethod,
    customerType: (sale) => sale.customer?.type ?? NO_CUSTOMER,
};

// ventas agrupadas por cubierta, marca, forma de pago o tipo de cliente, de más a menos cubiertas vendidas
export const getRanking = async ({ by, ...range }) => {
    const zero = new Prisma.Decimal(0);
    const rows = new Map();

    for (const sale of await findSales(range)) {
        for (const item of splitDiscount(sale)) {
            const name = RANKINGS[by](sale, item);
            const row = rows.get(name) ?? { name, sales: new Set(), units: 0, revenue: zero, cost: zero };
            row.sales.add(sale.id); // una venta con dos ítems del mismo grupo cuenta una vez
            row.units += item.quantity;
            row.revenue = row.revenue.plus(item.revenue);
            row.cost = row.cost.plus(item.cost);
            rows.set(name, row);
        }
    }

    return [...rows.values()]
        .map((row) => ({ ...row, sales: row.sales.size, profit: row.revenue.minus(row.cost) }))
        .sort((a, b) => b.units - a.units || b.profit.comparedTo(a.profit));
};
