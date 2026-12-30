import { useEffect, useState } from "react";
import { api } from "./api.js";
import { formatDateTime, periodRange, PERIODS } from "./dates.js";
import Dialog, { Section } from "./Dialog.jsx";
import { ConfirmForm, Field, Select } from "./Form.jsx";
import { formatMoney, PAYMENTS } from "./format.js";
import { tireName } from "./tires.js";

export default function Sales({ isOwner }) {
    const [period, setPeriod] = useState("month");
    const [range, setRange] = useState(() => periodRange("month"));
    const [sales, setSales] = useState(null);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0); // al sumarle 1 se vuelve a pedir la lista
    const [open, setOpen] = useState(null); // id de la venta abierta
    const [done, setDone] = useState("");

    const { from, to } = range;
    const reversed = from && to && from > to;

    useEffect(() => {
        if (reversed) return;
        let current = true; // si cambia el período antes de que llegue la respuesta, esa respuesta se descarta
        setError("");
        api(`/sales?${new URLSearchParams(Object.entries({ from, to }).filter(([, day]) => day))}`)
            .then((list) => current && setSales(list))
            .catch((err) => current && setError(err.message));
        return () => { current = false; };
    }, [from, to, reversed, version]);

    const choose = (value) => {
        setPeriod(value);
        if (value !== "custom") setRange(periodRange(value));
    };
    const valid = sales?.filter((sale) => sale.status !== "ANULADA");

    return (
        <>
            <div className="mt-5 flex flex-wrap items-end gap-3">
                <Select label="Período" options={PERIODS} value={period} onChange={(e) => choose(e.target.value)} className="w-48" />
                {period === "custom" && <>
                    <Field label="Desde" type="date" required={false} value={from} onChange={(e) => setRange({ from: e.target.value, to })} className="w-44" />
                    <Field label="Hasta" type="date" required={false} value={to} onChange={(e) => setRange({ from, to: e.target.value })} className="w-44" />
                </>}
            </div>
            <p role="status" className={done && "mt-4 rounded-md bg-franja px-4 py-3 text-lg"}>{done}</p>

            {reversed && <p role="alert" className="mt-6 text-lg text-alerta">La fecha “Desde” tiene que ser anterior a “Hasta”.</p>}
            {error && (
                <p role="alert" className="mt-6 text-lg text-alerta">
                    {error} <button onClick={() => setVersion(version + 1)} className="underline">Probar de nuevo</button>
                </p>
            )}
            {!sales && !error && <p className="mt-6 text-lg text-gris">Cargando…</p>}
            {sales && !error && !reversed && (sales.length === 0
                ? <p className="mt-6 text-lg text-gris">No hay ventas en estas fechas.</p>
                : <>
                    <p className="mt-6 text-lg">
                        <strong>{valid.length === 1 ? "1 venta" : `${valid.length} ventas`}</strong> por <strong>{formatMoney(valid.reduce((sum, sale) => sum + Number(sale.total), 0))}</strong>
                        {valid.length < sales.length && <span className="text-gris"> (sin contar las anuladas)</span>}
                    </p>
                    <SaleList sales={sales} onOpen={(id) => { setDone(""); setOpen(id); }} />
                </>)}

            {open && (
                <SaleDetail
                    id={open}
                    isOwner={isOwner}
                    onClose={() => setOpen(null)}
                    onCancelled={() => {
                        setOpen(null);
                        setDone(`Anulaste la venta ${open}. Las cubiertas volvieron al stock.`);
                        setVersion(version + 1);
                    }}
                />
            )}
        </>
    );
}

// en pantallas chicas cada fila se acomoda en dos renglones, por eso el grid
function SaleList({ sales, onOpen }) {
    return (
        <table className="mt-3 w-full rounded-lg bg-white text-left max-lg:block">
            <thead className="text-sm text-gris max-lg:sr-only">
                <tr>
                    <th className="px-4 py-3 font-normal">Venta</th>
                    <th className="px-4 py-3 font-normal">Cliente</th>
                    <th className="px-4 py-3 font-normal">Forma de pago</th>
                    <th className="px-4 py-3 text-right font-normal">Total</th>
                    <th><span className="sr-only">Acciones</span></th>
                </tr>
            </thead>
            <tbody className="max-lg:block">
                {sales.map((sale) => {
                    const cancelled = sale.status === "ANULADA";
                    return (
                        <tr key={sale.id} className="border-t border-taller max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:gap-x-3 max-lg:p-3 lg:*:px-4 lg:*:py-3">
                            <td className="max-lg:col-span-2 max-lg:text-sm max-lg:text-gris">
                                <span className="whitespace-nowrap">{formatDateTime(sale.date)}</span>
                                <span className="block text-sm text-gris max-lg:ml-2 max-lg:inline">Venta {sale.id}</span>
                            </td>
                            <td className="text-lg font-semibold wrap-anywhere">{sale.customer?.name ?? "Cliente sin datos"}</td>
                            <td className="max-lg:order-1">{PAYMENTS[sale.paymentMethod]}</td>
                            <td className="text-right text-lg font-bold whitespace-nowrap">
                                <span className={cancelled ? "font-normal text-gris line-through" : ""}>{formatMoney(sale.total)}</span>
                                {cancelled && <span className="block text-base text-alerta">Anulada</span>}
                            </td>
                            <td className="text-right max-lg:order-2 max-lg:col-span-2 max-lg:mt-3">
                                <button onClick={() => onOpen(sale.id)} aria-label={`Ver venta ${sale.id}`} className="rounded-md border border-gris px-4 py-2 hover:bg-taller max-lg:w-full">Ver</button>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}

function SaleDetail({ id, isOwner, onClose, onCancelled }) {
    const [sale, setSale] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => { api(`/sales/${id}`).then(setSale, (err) => setError(err.message)); }, [id]);

    const cancel = async () => {
        await api(`/sales/${id}/cancel`, { method: "POST" });
        onCancelled();
    };

    return (
        <Dialog title={`Venta ${id}`} onClose={onClose}>
            {error && <p role="alert" className="mt-4 text-alerta">{error}</p>}
            {!sale && !error && <p className="mt-4 text-gris">Cargando…</p>}
            {sale && <SaleData sale={sale} isOwner={isOwner} />}
            {sale && isOwner && sale.status !== "ANULADA" && (
                <div className="mt-5 border-t border-gris/40">
                    <Section title="Anular venta">
                        <ConfirmForm button="Anular venta" confirm="Sí, quiero anularla" onSubmit={cancel}>
                            Las cubiertas vuelven al stock y la venta deja de contar en tus ganancias. Queda en la lista como anulada. No se puede deshacer.
                        </ConfirmForm>
                    </Section>
                </div>
            )}
        </Dialog>
    );
}

function SaleData({ sale, isOwner }) {
    const sum = (field) => sale.items.reduce((total, item) => total + Number(item[field]) * item.quantity, 0);
    const [cancellation] = sale.stockMovements;

    return (
        <>
            <p className="mt-1 text-gris">{formatDateTime(sale.date)}</p>
            {sale.status === "ANULADA" && (
                <p className="mt-3 font-semibold text-alerta">
                    Anulada{cancellation && ` el ${formatDateTime(cancellation.createdAt)}`}{cancellation?.user && ` por ${cancellation.user.name}`}
                </p>
            )}
            <ul className="mt-4 border-t border-gris/40">
                {sale.items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4 border-b border-taller py-3">
                        <span>
                            <strong>{item.quantity} de {tireName(item.product)}</strong>
                            <span className="block text-sm text-gris">{formatMoney(item.unitPrice)} cada una{isOwner && `, costo ${formatMoney(item.unitCost)}`}</span>
                        </span>
                        <span className="whitespace-nowrap">{formatMoney(item.unitPrice * item.quantity)}</span>
                    </li>
                ))}
            </ul>
            <dl className="mt-3 space-y-1.5">
                {Number(sale.discount) > 0 && <Row name="Descuento">− {formatMoney(sale.discount)}</Row>}
                <Row name="Total"><strong className="text-2xl">{formatMoney(sale.total)}</strong></Row>
                {isOwner && sale.status !== "ANULADA" && <>
                    <Row name="Costo">{formatMoney(sum("unitCost"))}</Row>
                    <Row name="Ganancia"><strong>{formatMoney(sale.total - sum("unitCost"))}</strong></Row>
                </>}
                <Row name="Forma de pago">{PAYMENTS[sale.paymentMethod]}</Row>
                <Row name="Cliente">{sale.customer ? [sale.customer.name, sale.customer.phone].filter(Boolean).join(", ") : "Cliente sin datos"}</Row>
                <Row name="Vendido por">{sale.user?.name ?? "Sin registrar"}</Row>
                {sale.notes && <Row name="Nota">{sale.notes}</Row>}
            </dl>
        </>
    );
}

const Row = ({ name, children }) => (
    <div className="flex items-baseline justify-between gap-6">
        <dt className="shrink-0 text-gris">{name}</dt>
        <dd className="text-right wrap-anywhere">{children}</dd>
    </div>
);
