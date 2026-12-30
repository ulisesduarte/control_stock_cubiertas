import { api } from "./api.js";
import { searchCustomers } from "./customers.js";
import Dialog, { Section } from "./Dialog.jsx";
import { ConfirmForm, Field, Form, Select } from "./Form.jsx";
import ListPage from "./ListPage.jsx";

const TYPES = { PARTICULAR: "Particular", GOMERIA: "Gomería", FLOTA: "Flota" };

export default function Customers({ isOwner }) {
    return (
        <ListPage
            path="/customers"
            search={searchCustomers}
            searchLabel="Buscar por nombre, teléfono o DNI/CUIT"
            notFound="Probá con menos letras, o cargalo si es nuevo."
            empty="Todavía no hay clientes cargados."
            addLabel="Cargar cliente"
            isOwner={isOwner}
            List={CustomerList}
            New={NewCustomer}
            Manage={ManageCustomer}
        />
    );
}

// en pantallas chicas cada fila se acomoda en dos renglones, por eso el grid
function CustomerList({ items, onOpen }) {
    return (
        <table className="mt-6 w-full rounded-lg bg-white text-left max-lg:block">
            <thead className="text-sm text-gris max-lg:sr-only">
                <tr>
                    <th className="px-4 py-3 font-normal">Cliente</th>
                    <th className="px-4 py-3 font-normal">Teléfono</th>
                    <th className="px-4 py-3 font-normal">Otros datos</th>
                    <th><span className="sr-only">Acciones</span></th>
                </tr>
            </thead>
            <tbody className="max-lg:block">
                {items.map((c) => (
                    <tr key={c.id} className="border-t border-taller max-lg:grid max-lg:grid-cols-[1fr_auto] max-lg:gap-x-3 max-lg:p-3 lg:*:px-4 lg:*:py-3">
                        <td className="wrap-anywhere">
                            <span className="block text-xl font-bold">{c.name}</span>
                            {TYPES[c.type]}
                        </td>
                        <td className="text-lg whitespace-nowrap">
                            {c.phone && <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="underline">{c.phone}</a>}
                        </td>
                        <td className="text-sm text-gris wrap-anywhere max-lg:col-span-2">
                            {[c.documentId, c.email, c.address].filter(Boolean).map((text) => <span key={text} className="block">{text}</span>)}
                        </td>
                        <td className="text-right max-lg:col-span-2 max-lg:mt-3">
                            <button onClick={() => onOpen(c)} aria-label={`Editar ${c.name}`} className="rounded-md border border-gris px-4 py-2 hover:bg-taller max-lg:w-full">Editar</button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function CustomerFields({ customer }) {
    return (
        <div className="grid grid-cols-2 gap-4">
            <Field label="Nombre" name="name" minLength="3" defaultValue={customer?.name} className="col-span-2" />
            <Select label="Tipo" name="type" options={TYPES} defaultValue={customer?.type} />
            <Field label="Teléfono (opcional)" name="phone" type="tel" required={false} defaultValue={customer?.phone} />
            <Field label="DNI o CUIT (opcional)" name="documentId" required={false} defaultValue={customer?.documentId} className="max-sm:col-span-2" />
            <Field label="Email (opcional)" name="email" type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" title="Escribilo así: nombre@correo.com" required={false} defaultValue={customer?.email} className="max-sm:col-span-2" />
            <Field label="Dirección (opcional)" name="address" required={false} defaultValue={customer?.address} className="col-span-2" />
        </div>
    );
}

// un campo vacío se guarda como "sin dato" (null), también al borrar uno que estaba.
// 409 = el documento ya existe; puede ser de alguien desactivado, que no aparece en la lista
const saveCustomer = (path, method, fields) => {
    const body = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim() || null]));
    return api(path, { method, body }).catch((err) => {
        throw err.status === 409 ? new Error("Ya hay un cliente con ese DNI o CUIT, quizás uno desactivado.") : err;
    });
};

// también se abre desde Vender, que usa el cliente recién creado
export function NewCustomer({ onClose, onDone }) {
    const submit = async (fields) => {
        const customer = await saveCustomer("/customers", "POST", fields);
        onDone(`Cargaste a ${customer.name}.`, customer);
    };
    return (
        <Dialog title="Cargar cliente" onClose={onClose}>
            <Form button="Cargar cliente" onSubmit={submit} className="mt-5"><CustomerFields /></Form>
        </Dialog>
    );
}

function ManageCustomer({ item: customer, isOwner, onClose, onDone }) {
    const path = `/customers/${customer.id}`;
    const edit = async (fields) => onDone(`Guardaste los datos de ${(await saveCustomer(path, "PATCH", fields)).name}.`);
    const deactivate = async () => {
        await api(path, { method: "DELETE" });
        onDone(`Desactivaste a ${customer.name}.`);
    };

    return (
        <Dialog title={customer.name} onClose={onClose}>
            <Form button="Guardar cambios" onSubmit={edit} className="mt-5"><CustomerFields customer={customer} /></Form>
            {isOwner && (
                <div className="mt-5 border-t border-gris/40">
                    <Section title="Desactivar">
                        <ConfirmForm button="Desactivar cliente" confirm="Sí, quiero desactivar" onSubmit={deactivate}>
                            Deja de aparecer en la lista y no se le puede vender. Sus compras anteriores no se pierden. Desde la app no se puede volver a activar.
                        </ConfirmForm>
                    </Section>
                </div>
            )}
        </Dialog>
    );
}
