import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { addToCart, saleTotals } from "./cart.js";
import { searchCustomers } from "./customers.js";
import { NewCustomer } from "./Customers.jsx";
import { Field, Form, IntegerField, MoneyField } from "./Form.jsx";
import { formatMoney, PAYMENTS } from "./format.js";
import { searchTires, tireName, tireSize } from "./tires.js";

export default function Sell({ isOwner }) {
    const [products, setProducts] = useState(null);
    const [customers, setCustomers] = useState([]);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [cart, setCart] = useState([]); // [{ product, quantity }]
    const [customer, setCustomer] = useState(null);
    const [discount, setDiscount] = useState("");
    const [newCustomer, setNewCustomer] = useState(false);
    const [receipt, setReceipt] = useState(null); // la última venta, hasta que empieza otra
    const ticket = useRef(null);

    const load = async () => {
        setError("");
        try {
            const [fresh, people] = await Promise.all([api("/products"), api("/customers")]);
            setProducts(fresh);
            setCustomers(people);
            // actualiza precio y stock de lo ya elegido; lo que no vino está desactivado
            setCart((current) => current.map((item) => ({
                ...item,
                product: fresh.find((p) => p.id === item.product.id) ?? { ...item.product, stock: 0 },
            })));
        } catch (err) {
            setError(err.message);
        }
    };
    useEffect(() => { load(); }, []);

    const add = (product) => {
        setReceipt(null);
        setCart(addToCart(cart, product));
        setQuery("");
        // en el celular baja hasta la venta; espera a que esté dibujada, si no todavía es chica y no baja
        setTimeout(() => {
            ticket.current?.focus({ preventScroll: true });
            ticket.current?.scrollIntoView({ block: "nearest" });
        });
    };

    const totals = saleTotals(cart, discount, isOwner);

    const sell = async ({ paymentMethod, notes }) => {
        const body = {
            customerId: customer?.id,
            paymentMethod,
            discount: totals.discount,
            notes: notes.trim() || null,
            items: cart.map(({ product, quantity }) => ({ productId: product.id, quantity: Number(quantity) })),
        };
        try {
            const sale = await api("/sales", { method: "POST", body });
            setReceipt({ sale, cart, customer, priceChanged: Number(sale.total) !== totals.total });
            setCart([]);
            setCustomer(null);
            setDiscount("");
            window.scrollTo(0, 0); // en el celular el resumen queda arriba, fuera de la vista
            load();
        } catch (err) {
            if (err.status === 409) await load(); // cambió el stock: que se vea el de ahora
            // sin respuesta no se sabe si la venta llegó a guardarse, y repetirla la cobraría dos veces
            if (!err.status) throw new Error("El servidor no respondió. Antes de repetir la venta, fijate en Cubiertas si el stock ya bajó: puede haber quedado registrada.");
            throw err;
        }
    };

    // sin nada escrito están todas; las que no tienen stock van al final
    const found = searchTires(products ?? [], query).sort((a, b) => (b.stock > 0) - (a.stock > 0));

    return (
        <>
            <div role="status">{receipt && <Receipt {...receipt} />}</div>
            {error && (
                <p role="alert" className="mt-5 text-lg text-alerta">
                    {error} <button onClick={load} className="underline">Probar de nuevo</button>
                </p>
            )}

            <div className="mt-5 grid items-start gap-6 lg:grid-cols-[1fr_23rem]">
                <section aria-label="Elegir cubiertas" className="min-w-0">
                    <Field label="Buscar por medida, marca o modelo" type="search" required={false} placeholder="205 55 16" value={query} onChange={(e) => setQuery(e.target.value)} />
                    {found.length > 0 && <Results items={found} onAdd={add} />}
                    {found.length === 0 && !error && (
                        <p className="mt-4 text-lg text-gris">
                            {!products ? "Cargando…" : query.trim() ? `Nada coincide con “${query}”. Probá solo con la medida o solo con la marca.` : "Todavía no hay cubiertas cargadas."}
                        </p>
                    )}
                </section>

                <section ref={ticket} tabIndex={-1} aria-labelledby="ticket" className="min-w-0 scroll-mt-18 rounded-lg bg-white p-5 outline-none">
                    <h2 id="ticket" className="text-xl font-bold">Esta venta</h2>
                    {cart.length === 0 ? <p className="mt-2 text-gris">Agregá una cubierta para empezar.</p> : (
                        <Form button="Confirmar venta" onSubmit={sell}>
                            {/* Enter en un campo enviaría el formulario y registraría la venta sin querer */}
                            <div onKeyDown={(e) => e.key === "Enter" && e.target.tagName === "INPUT" && e.preventDefault()} className="space-y-5">
                                <CartItems cart={cart} onChange={setCart} />
                                <CustomerPicker customers={customers} customer={customer} onPick={setCustomer} onNew={() => setNewCustomer(true)} />
                                <fieldset>
                                    <legend>Forma de pago</legend>
                                    <div className="mt-1 flex flex-wrap gap-2">
                                        {Object.entries(PAYMENTS).map(([value, name]) => (
                                            <label key={value} className="flex cursor-pointer items-center gap-2 rounded-md border border-gris px-3 py-2.5 has-checked:bg-caucho has-checked:font-semibold has-checked:text-white">
                                                <input type="radio" name="paymentMethod" value={value} required className="accent-marca" /> {name}
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                                <div>
                                    <MoneyField label="Descuento en pesos (opcional)" required={false} value={discount} onChange={(e) => setDiscount(e.target.value)} hint={!isOwner && `Podés descontar hasta ${formatMoney(totals.maxDiscount)}`} />
                                    {totals.discount > totals.maxDiscount && <p role="alert" className="mt-1 text-alerta">El descuento más alto para esta venta es {formatMoney(totals.maxDiscount)}.</p>}
                                </div>
                                <Field label="Nota (opcional)" name="notes" required={false} />
                                <p className="flex items-baseline justify-between border-t border-gris/40 pt-4 text-lg">
                                    Total <strong className="text-3xl">{formatMoney(totals.total)}</strong>
                                </p>
                            </div>
                        </Form>
                    )}
                </section>
            </div>

            {/* fuera del formulario de la venta: un formulario no puede ir adentro de otro */}
            {newCustomer && (
                <NewCustomer
                    onClose={() => setNewCustomer(false)}
                    onDone={(message, created) => {
                        setCustomers([...customers, created]);
                        setCustomer(created);
                        setNewCustomer(false);
                    }}
                />
            )}
        </>
    );
}

// la lista se desliza adentro de su cuadro: así "Esta venta" queda a mano aunque haya muchas cubiertas
function Results({ items, onAdd }) {
    return (
        <ul className="mt-4 max-h-[60dvh] overflow-y-auto rounded-lg bg-white">
            {items.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 border-t border-taller p-4 first:border-0">
                    <div className="min-w-0">
                        <span className="block text-xl font-bold">{tireSize(p)}</span>
                        {p.brand} {p.model}
                        <span className="block"><strong>{formatMoney(p.salePrice)}</strong> <span className="ml-2 text-sm text-gris">{p.stock > 0 && `${p.stock} en stock`}</span></span>
                    </div>
                    {p.stock > 0
                        ? <button onClick={() => onAdd(p)} aria-label={`Agregar ${tireName(p)}`} className="rounded-md bg-caucho px-4 py-2.5 font-semibold text-white hover:bg-black">Agregar</button>
                        : <span className="whitespace-nowrap text-alerta">Sin stock</span>}
                </li>
            ))}
        </ul>
    );
}

function CartItems({ cart, onChange }) {
    return (
        <ul>
            {cart.map(({ product: p, quantity }) => (
                <li key={p.id} className="border-b border-taller py-3">
                    <span className="block font-semibold">{tireName(p)}</span>
                    <span className="text-sm text-gris">{formatMoney(p.salePrice)} cada una, {p.stock} en stock</span>
                    <div className="mt-1 flex items-end gap-3">
                        <IntegerField
                            label={<span className="sr-only">Cantidad de {tireName(p)}</span>}
                            max={p.stock}
                            value={quantity}
                            onChange={(e) => onChange(cart.map((item) => item.product.id === p.id ? { ...item, quantity: e.target.value } : item))}
                            className="w-24"
                        />
                        <button type="button" onClick={() => onChange(cart.filter((item) => item.product.id !== p.id))} aria-label={`Quitar ${tireName(p)}`} className="py-3 underline">Quitar</button>
                        <span className="ml-auto py-3 text-lg font-semibold">{formatMoney(saleTotals([{ product: p, quantity }], "", true).total)}</span>
                    </div>
                </li>
            ))}
        </ul>
    );
}

function CustomerPicker({ customers, customer, onPick, onNew }) {
    const [query, setQuery] = useState("");

    if (customer) {
        return (
            <p>
                Cliente
                <span className="mt-1 flex items-center justify-between gap-3 rounded-md bg-taller px-3 py-3 text-lg">
                    <strong className="min-w-0 wrap-anywhere">{customer.name}</strong>
                    <button type="button" onClick={() => { setQuery(""); onPick(null); }} className="text-base underline">Cambiar</button>
                </span>
            </p>
        );
    }
    const found = query.trim() ? searchCustomers(customers, query).slice(0, 5) : [];
    return (
        <div>
            <Field label="Cliente (opcional)" type="search" required={false} placeholder="Nombre o teléfono" value={query} onChange={(e) => setQuery(e.target.value)} />
            <ul>
                {found.map((c) => (
                    <li key={c.id}>
                        <button type="button" onClick={() => onPick(c)} className="w-full border-b border-taller px-3 py-2.5 text-left wrap-anywhere hover:bg-taller">
                            <strong>{c.name}</strong> <span className="text-sm text-gris">{c.phone}</span>
                        </button>
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-sm text-gris">
                {query.trim() && found.length === 0 ? "No está en la lista. " : "Si no elegís, queda como “Cliente sin datos”. "}
                <button type="button" onClick={onNew} className="text-caucho underline">Cargar cliente nuevo</button>
            </p>
        </div>
    );
}

// los importes salen de lo que guardó el servidor, no de lo que calculó la pantalla
function Receipt({ sale, cart, customer, priceChanged }) {
    return (
        <div className="mt-5 rounded-lg bg-caucho p-5 text-white">
            <h2 className="text-2xl font-bold">Venta {sale.id} registrada: {formatMoney(sale.total)}</h2>
            {priceChanged && <p className="mt-1 font-semibold">Cambió un precio mientras armabas la venta. El total que vale es este.</p>}
            <ul className="mt-2">
                {cart.map(({ product, quantity }) => <li key={product.id}>{quantity} de {tireName(product)}</li>)}
            </ul>
            <p className="mt-2">
                {customer?.name ?? "Cliente sin datos"}, {PAYMENTS[sale.paymentMethod].toLowerCase()}
                {Number(sale.discount) > 0 && `, con ${formatMoney(sale.discount)} de descuento`}
            </p>
        </div>
    );
}
