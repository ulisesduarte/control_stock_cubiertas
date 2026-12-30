import { useState } from "react";
import { download } from "./api.js";
import { CUSTOMER_TYPES } from "./customers.js";
import { formatDateTime, formatPeriod, isReversed, rangeQuery } from "./dates.js";
import { Select } from "./Form.jsx";
import { formatMoney, PAYMENTS } from "./format.js";
import { LoadState, PeriodPicker, startPeriod } from "./Period.jsx";
import { useApi } from "./useApi.js";

const GROUPS = { week: "Semana a semana", month: "Mes a mes", year: "Año a año" };
const RANKINGS = { product: "Cubierta", brand: "Marca", paymentMethod: "Forma de pago", customerType: "Tipo de cliente" };
const NAMES = { ...PAYMENTS, ...CUSTOMER_TYPES }; // EFECTIVO → Efectivo; las cubiertas y marcas quedan como vienen

// columnas de las planillas: título, campo, y si es un número o plata
const RESULT = [["Cobrado", "revenue", "money"], ["Costo", "cost", "money"], ["Ganancia", "profit", "money"]];
const COUNT = [["Ventas", "sales", "number"], ["Cubiertas", "units", "number"]];
const SOLD = [
    ["Venta", "saleId"], ["Fecha", "date"], ["Cliente", "customer"], ["Cubierta", "product"], ["Cantidad", "quantity", "number"],
    ["Precio unitario", "unitPrice", "money"], ["Descuento", "discount", "money"], ["Cobrado", "revenue", "money"],
    ["Forma de pago", "paymentMethod"], ["Vendido por", "seller"], ["Costo", "cost", "money"], ["Ganancia", "profit", "money"],
];

export default function Reports() {
    const [range, setRange] = useState(() => startPeriod("year"));
    const [group, setGroup] = useState("month");
    const [by, setBy] = useState("product");

    const path = (name, extra) => !isReversed(range) && `/reports/${name}?${rangeQuery(range, extra)}`;
    const summary = useApi(path("summary"));
    const total = summary.data;
    const hasSales = total?.sales > 0;
    // lo demás se pide recién cuando se sabe que hubo ventas
    const periods = useApi(hasSales && path("periods", { group }));
    const ranking = useApi(hasSales && path("ranking", { by }));
    const sold = useApi(hasSales && path("sales"));

    return (
        <>
            <div className="mt-5"><PeriodPicker value={range} onChange={setRange} /></div>
            <LoadState {...summary} />
            {total && !hasSales && <p className="mt-6 text-lg text-gris">No hubo ventas en estas fechas.</p>}
            {hasSales && <>
                <Summary total={total} />

                <Block title="Cómo viene el negocio" state={periods} picker={<Select label="Comparar" options={GROUPS} value={group} onChange={(e) => setGroup(e.target.value)} className="w-52" />}>
                    <Sheet label="Cómo viene el negocio" columns={[["Período", "name"], ...COUNT, ["Descuentos", "discounts", "money"], ...RESULT]} rows={periods.data?.map((row) => ({ ...row, name: formatPeriod(row.start, group) }))} total={total} />
                </Block>

                <Block title="Lo más vendido" state={ranking} picker={<Select label="Ver por" options={RANKINGS} value={by} onChange={(e) => setBy(e.target.value)} className="w-52" />}>
                    <Sheet label="Lo más vendido" columns={[[RANKINGS[by], "name"], ...COUNT, ...RESULT]} rows={ranking.data?.map((row) => ({ ...row, name: NAMES[row.name] ?? row.name }))} />
                </Block>

                <Block title="Planilla de ventas" state={sold} picker={<ExcelButton path={path("sales/excel", { group })} range={range} />}>
                    <Sheet
                        label="Planilla de ventas"
                        columns={SOLD}
                        rows={sold.data?.map((row) => ({ ...row, date: formatDateTime(row.date), paymentMethod: PAYMENTS[row.paymentMethod] }))}
                        total={{ ...total, quantity: total.units, discount: total.discounts }}
                    />
                </Block>
            </>}
        </>
    );
}

// la cuenta completa a la vista: lo cobrado menos el costo da la ganancia
function Summary({ total }) {
    const lost = total.profit < 0;
    const amount = "block text-2xl font-bold whitespace-nowrap text-caucho";
    return (
        <section aria-label="Resumen" className="mt-6 rounded-lg bg-white p-5 md:p-7">
            <p className="flex flex-wrap items-end gap-x-5 gap-y-3 text-gris">
                <span>Cobraste <span className={amount}>{formatMoney(total.revenue)}</span></span>
                <span className={amount}>−</span>
                <span>Te costaron <span className={amount}>{formatMoney(total.cost)}</span></span>
                <span className={amount}>=</span>
                <span className={`rounded-md px-4 py-2 ${lost ? "bg-alerta text-white" : "bg-franja text-caucho"}`}>
                    {lost ? "Perdiste" : "Ganaste"} <span className="block text-4xl font-bold whitespace-nowrap">{formatMoney(total.profit)}</span>
                </span>
            </p>
            <p className="mt-4">
                {total.sales === 1 ? "1 venta" : `${total.sales} ventas`}, {total.units === 1 ? "1 cubierta" : `${total.units} cubiertas`}
                {total.discounts > 0 && `, ${formatMoney(total.discounts)} en descuentos`}. No incluye el combustible de las entregas.
            </p>
        </section>
    );
}

const Block = ({ title, picker, state, children }) => (
    <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold">{title}</h2>
            {picker}
        </div>
        <LoadState {...state} />
        {state.data && children}
    </section>
);

function ExcelButton({ path, range: { from, to } }) {
    const [error, setError] = useState("");
    const [working, setWorking] = useState(false);
    const create = async () => {
        setError("");
        setWorking(true);
        try {
            await download(path, `${["ventas", from && `desde ${from}`, to && `hasta ${to}`].filter(Boolean).join(" ")}.xlsx`);
        } catch (err) {
            setError(err.message);
        }
        setWorking(false);
    };
    return (
        <div>
            <button onClick={create} disabled={working} className="rounded-md bg-caucho px-5 py-3 text-lg font-semibold text-white hover:bg-black disabled:opacity-60">
                {working ? "Un momento…" : "Crear Excel"}
            </button>
            <p role="alert" className="text-alerta">{error}</p>
        </div>
    );
}

// tabla con aspecto de Excel: cuadrícula, filas numeradas, y títulos y total que quedan fijos al bajar.
// se puede enfocar con el teclado para moverla con las flechas
function Sheet({ label, columns, rows, total }) {
    const cell = "border-r border-b border-gris/30 px-3 py-2 whitespace-nowrap";
    const show = (value, kind) => (kind === "money" && value !== undefined ? formatMoney(value) : value);
    const look = (value, kind) => `${cell} ${kind ? "text-right" : ""} ${value < 0 ? "font-semibold text-alerta" : ""}`;

    return (
        <div tabIndex={0} role="region" aria-label={label} className="mt-3 max-h-[70vh] w-fit max-w-full overflow-auto border-t border-l border-gris/30 bg-white">
            <table className="border-separate border-spacing-0">
                <thead className="sticky top-0 bg-taller text-left">
                    <tr>
                        <th className={cell}><span className="sr-only">Fila</span></th>
                        {columns.map(([name, , kind]) => <th key={name} className={`${cell} font-semibold ${kind ? "text-right" : ""}`}>{name}</th>)}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, index) => (
                        <tr key={index}>
                            <th className={`${cell} bg-taller text-center text-sm font-normal text-gris`}>{index + 1}</th>
                            {columns.map(([name, field, kind]) => <td key={name} className={look(row[field], kind)}>{show(row[field], kind)}</td>)}
                        </tr>
                    ))}
                </tbody>
                {total && (
                    <tfoot className="sticky bottom-0 bg-taller font-bold">
                        <tr>
                            <td className={cell} />
                            {columns.map(([name, field, kind], index) => (
                                <td key={name} className={look(total[field], kind)}>{index === 0 ? "Total" : kind && show(total[field], kind)}</td>
                            ))}
                        </tr>
                    </tfoot>
                )}
            </table>
        </div>
    );
}
