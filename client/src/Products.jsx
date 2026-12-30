import { api } from "./api.js";
import Dialog, { Section } from "./Dialog.jsx";
import { ConfirmForm, Field, Form, IntegerField, MoneyField, Select } from "./Form.jsx";
import { formatAmount, formatMoney, parseMoney } from "./format.js";
import ListPage from "./ListPage.jsx";
import { searchTires, tireName, tireSize } from "./tires.js";

const TYPES = { AUTO: "Auto", CAMIONETA: "Camioneta", CAMION: "Camión" };

export default function Products({ isOwner }) {
    return (
        <ListPage
            path="/products"
            search={searchTires}
            searchLabel="Buscar por medida, marca o modelo"
            placeholder="205 55 16"
            notFound="Probá solo con la medida o solo con la marca."
            empty="Todavía no hay cubiertas cargadas."
            addLabel={isOwner && "Cargar cubierta"}
            isOwner={isOwner}
            List={ProductList}
            New={NewProduct}
            Manage={ManageProduct}
        />
    );
}

// en pantallas chicas cada fila se acomoda en dos renglones, por eso el grid
function ProductList({ items, isOwner, onOpen }) {
    return (
        <table className="mt-6 w-full rounded-lg bg-white text-left max-lg:block">
            <thead className="text-sm text-gris max-lg:sr-only">
                <tr>
                    <th className="px-4 py-3 font-normal">Cubierta</th>
                    <th className="px-4 py-3 text-right font-normal">Precio</th>
                    {isOwner && <th className="px-4 py-3 text-right font-normal">Costo</th>}
                    <th className="px-4 py-3 text-right font-normal">Stock</th>
                    {isOwner && <th><span className="sr-only">Acciones</span></th>}
                </tr>
            </thead>
            <tbody className="max-lg:block">
                {items.map((p) => (
                    <tr key={p.id} className="border-t border-taller max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:p-3 lg:*:px-4 lg:*:py-3">
                        <td>
                            <span className="block text-xl font-bold whitespace-nowrap">{tireSize(p)}</span>
                            {p.brand} {p.model} <span className="block text-sm text-gris">{TYPES[p.type]}, código {p.sku}</span>
                        </td>
                        <td className="text-right text-xl font-semibold whitespace-nowrap">{formatMoney(p.salePrice)}</td>
                        {isOwner && <td className="whitespace-nowrap text-gris lg:text-right"><span className="lg:hidden">Costo </span>{formatMoney(p.costPrice)}</td>}
                        <td className="text-right whitespace-nowrap max-lg:col-start-2">
                            {p.stock > 0 ? `${p.stock} en stock` : <span className="font-semibold text-alerta">Sin stock</span>}
                        </td>
                        {isOwner && (
                            <td className="text-right max-lg:col-span-2 max-lg:mt-3">
                                <button onClick={() => onOpen(p)} aria-label={`Administrar ${tireName(p)}`} className="rounded-md border border-gris px-4 py-2 hover:bg-taller max-lg:w-full">Administrar</button>
                            </td>
                        )}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

// los datos de la cubierta, para cargarla o cambiarlos
function ProductFields({ product }) {
    return (
        <div className="grid grid-cols-6 gap-4">
            <Field label="Marca" name="brand" defaultValue={product?.brand} className="col-span-3" />
            <Field label="Modelo" name="model" defaultValue={product?.model} className="col-span-3" />
            <IntegerField label="Ancho" name="width" max="999" placeholder="205" defaultValue={product?.width} className="col-span-2" />
            <IntegerField label="Perfil" name="aspectRatio" max="99" placeholder="55" defaultValue={product?.aspectRatio} className="col-span-2" />
            <IntegerField label="Rodado" name="rimSize" max="99" placeholder="16" defaultValue={product?.rimSize} className="col-span-2" />
            <Select label="Tipo" name="type" options={TYPES} defaultValue={product?.type} className="col-span-3" />
            <Field label="Código" name="sku" defaultValue={product?.sku} hint="Uno distinto para cada cubierta" className="col-span-3" />
            <MoneyField label="Costo" name="costPrice" defaultValue={product && formatAmount(product.costPrice)} hint="Lo que pagaste cada una" className="col-span-3" />
            <MoneyField label="Precio de venta" name="salePrice" defaultValue={product && formatAmount(product.salePrice)} className="col-span-3" />
        </div>
    );
}

const readProduct = (fields) => ({
    sku: fields.sku.trim(),
    brand: fields.brand.trim(),
    model: fields.model.trim(),
    type: fields.type,
    width: Number(fields.width),
    aspectRatio: Number(fields.aspectRatio),
    rimSize: Number(fields.rimSize),
    costPrice: parseMoney(fields.costPrice),
    salePrice: parseMoney(fields.salePrice),
});

// 409 = el código ya existe; puede ser de una desactivada, que no aparece en la lista
const saveProduct = (path, options) =>
    api(path, options).catch((err) => {
        throw err.status === 409 ? new Error("Ya hay una cubierta con ese código, quizás una desactivada. Usá otro.") : err;
    });

function NewProduct({ onClose, onDone }) {
    const submit = async (fields) => {
        const product = await saveProduct("/products", { method: "POST", body: { ...readProduct(fields), stock: Number(fields.stock) } });
        onDone(`Cargaste ${tireName(product)}.`);
    };
    return (
        <Dialog title="Cargar cubierta" onClose={onClose}>
            <Form button="Cargar cubierta" onSubmit={submit} className="mt-5">
                <ProductFields />
                <IntegerField label="¿Cuántas tenés?" name="stock" min="0" max="9999" defaultValue="0" className="mt-4" />
            </Form>
        </Dialog>
    );
}

function ManageProduct({ item: product, onClose, onDone }) {
    const path = `/products/${product.id}`;
    const name = tireName(product);

    const addStock = async (fields) => {
        const body = { quantity: Number(fields.quantity), unitCost: parseMoney(fields.unitCost) };
        const { product: updated } = await api(`${path}/ingresses`, { method: "POST", body });
        onDone(`Sumaste ${body.quantity} a ${name}. Ahora hay ${updated.stock}, con un costo promedio de ${formatMoney(updated.costPrice)}.`);
    };
    const edit = async (fields) => {
        // manda solo lo que cambió: si no, pisaría un costo que se actualizó mientras la ventana estaba abierta
        const changes = Object.entries(readProduct(fields)).filter(([key, value]) => String(value) !== String(typeof value === "number" ? Number(product[key]) : product[key]));
        if (changes.length === 0) throw new Error("No cambiaste ningún dato.");
        onDone(`Guardaste los cambios de ${tireName(await saveProduct(path, { method: "PATCH", body: Object.fromEntries(changes) }))}.`);
    };
    const fixStock = async (fields) => {
        const body = { quantity: Number(fields.quantity) * Number(fields.sign), reason: fields.reason };
        const { product: updated } = await api(`${path}/adjustments`, { method: "POST", body });
        onDone(`Corregiste el stock de ${name}. Ahora hay ${updated.stock}.`);
    };
    const deactivate = async () => {
        await api(path, { method: "DELETE" });
        onDone(`Desactivaste ${name}.`);
    };

    return (
        <Dialog title={name} onClose={onClose}>
            <p className="mt-1 text-gris">{product.stock} en stock, costo {formatMoney(product.costPrice)}</p>
            <div className="mt-4 divide-y divide-gris/40 border-y border-gris/40">
                <Section title="Sumar stock" open>
                    <Form button="Sumar stock" onSubmit={addStock}>
                        <div className="grid grid-cols-2 items-start gap-4">
                            <IntegerField label="¿Cuántas compraste?" name="quantity" max="9999" />
                            <MoneyField label="¿Cuánto pagaste cada una?" name="unitCost" />
                        </div>
                        <p className="mt-2 text-sm text-gris">El costo promedio se calcula solo.</p>
                    </Form>
                </Section>
                <Section title="Cambiar precio o datos">
                    <Form button="Guardar cambios" onSubmit={edit}><ProductFields product={product} /></Form>
                </Section>
                <Section title="Corregir el stock">
                    <p className="mb-3 text-gris">Usalo si contaste y no coincide, o si una se rompió. Las ventas ya se descuentan solas.</p>
                    <Form button="Corregir stock" onSubmit={fixStock}>
                        <div className="grid grid-cols-2 gap-4">
                            <Select label="En el local hay" name="sign" options={{ "-1": "Menos", 1: "Más" }} />
                            <IntegerField label="¿Cuántas de diferencia?" name="quantity" max="9999" />
                        </div>
                        <Field label="Motivo" name="reason" placeholder="Se rompió una" className="mt-4" />
                    </Form>
                </Section>
                <Section title="Desactivar">
                    <ConfirmForm button="Desactivar cubierta" confirm="Sí, quiero desactivar" onSubmit={deactivate}>
                        Deja de aparecer en la lista y no se puede vender. Las ventas anteriores no se pierden. Desde la app no se puede volver a activar.
                    </ConfirmForm>
                </Section>
            </div>
        </Dialog>
    );
}
