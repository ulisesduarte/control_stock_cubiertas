import writeExcelFile, { mapObjectsToDataRows } from "write-excel-file/node";
import { getSummary, listPeriods, listSoldItems } from "./report.service.js";
import { localTime } from "./sale.service.js";

const MONEY = "#,##0.00";

const column = (header, width, value, format) => ({
    header: { value: header, fontWeight: "bold" },
    width,
    cell: (row) => ({ value: value(row), format }),
});
// Number: así Excel lo guarda como número y se puede sumar
const money = (header, field) => column(header, 15, (row) => Number(row[field]), MONEY);

const SALES_COLUMNS = [
    column("Venta", 8, (row) => row.saleId),
    column("Fecha", 17, (row) => localTime(row.date), "dd/mm/yyyy hh:mm"),
    column("Cliente", 24, (row) => row.customer),
    column("Cubierta", 48, (row) => row.product),
    column("Cantidad", 10, (row) => row.quantity),
    money("Precio unitario", "unitPrice"),
    money("Descuento", "discount"),
    money("Cobrado", "revenue"),
    column("Forma de pago", 16, (row) => row.paymentMethod),
    column("Vendido por", 20, (row) => row.seller),
    money("Costo", "cost"),
    money("Ganancia", "profit"),
];

const PERIODS = {
    year: ["Año", "yyyy"],
    month: ["Mes", "mm/yyyy"],
    week: ["Semana del", "dd/mm/yyyy"],
};

const summaryColumns = (group) => {
    const [header, format] = PERIODS[group];
    return [
        // la última fila es el total y no tiene fecha
        { ...column(header, 14), cell: ({ start }) => (start ? { value: new Date(start), format } : { value: "Total", fontWeight: "bold" }) },
        column("Ventas", 10, (row) => row.sales),
        column("Cubiertas", 10, (row) => row.units),
        money("Descuentos", "discounts"),
        money("Cobrado", "revenue"),
        money("Costo", "cost"),
        money("Ganancia", "profit"),
    ];
};

const sheet = (name, rows, columns) => ({ sheet: name, data: mapObjectsToDataRows(rows, columns), columns, stickyRowsCount: 1 });

// el Excel con lo mismo que se ve en la app: la planilla de ventas y el resumen
export const buildSalesExcel = async ({ group, ...range }) => {
    const [items, periods, total] = await Promise.all([listSoldItems(range), listPeriods({ group, ...range }), getSummary(range)]);
    return writeExcelFile([
        sheet("Ventas", items, SALES_COLUMNS),
        sheet("Resumen", [...periods, total], summaryColumns(group)),
    ]).toBuffer();
};
