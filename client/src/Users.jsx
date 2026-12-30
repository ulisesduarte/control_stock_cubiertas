import { api, getSession } from "./api.js";
import Dialog from "./Dialog.jsx";
import { ConfirmForm, Field, Form } from "./Form.jsx";
import ListPage from "./ListPage.jsx";

export default function Users() {
    return <ListPage path="/users" addLabel="Crear empleado" List={UserList} New={NewUser} Manage={DeactivateUser} />;
}

function UserList({ items, onOpen }) {
    const me = getSession().user.id;
    return (
        <ul className="mt-6 rounded-lg bg-white">
            {items.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-taller p-4 first:border-0">
                    <div className="min-w-0 wrap-anywhere">
                        <span className={`block text-xl font-bold ${u.active ? "" : "text-gris"}`}>{u.name}</span>
                        {u.role === "DUENO" ? "Dueño" : "Empleado"}
                        <span className="block text-sm text-gris">{u.email}</span>
                    </div>
                    {!u.active && <span className="text-alerta">Sin acceso</span>}
                    {u.id === me && <span className="text-gris">Tu cuenta</span>}
                    {u.active && u.id !== me && (
                        <button onClick={() => onOpen(u)} aria-label={`Dar de baja a ${u.name}`} className="rounded-md border border-gris px-4 py-2 hover:bg-taller">Dar de baja</button>
                    )}
                </li>
            ))}
        </ul>
    );
}

function NewUser({ onClose, onDone }) {
    const submit = async ({ repeated, ...body }) => {
        if (body.password !== repeated) throw new Error("Las dos contraseñas no son iguales. Escribilas de nuevo.");
        const user = await api("/users", { method: "POST", body }).catch((err) => {
            // 409 = el email ya existe; puede ser de alguien dado de baja
            throw err.status === 409 ? new Error("Ya hay una cuenta con ese email, quizás una dada de baja. Usá otro.") : err;
        });
        onDone(`Creaste la cuenta de ${user.name}. Ya puede entrar con su email y la contraseña que elegiste.`);
    };
    return (
        <Dialog title="Crear empleado" onClose={onClose}>
            <Form button="Crear empleado" onSubmit={submit} className="mt-5">
                <div className="space-y-4">
                    <Field label="Nombre" name="name" minLength="3" autoComplete="off" />
                    <Field label="Email" name="email" type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" title="Escribilo así: nombre@correo.com" hint="Lo va a usar para entrar" autoComplete="off" />
                    <Field label="Contraseña" name="password" type="password" minLength="8" hint="8 caracteres como mínimo. Anotala para pasársela: después no se puede ver." autoComplete="new-password" />
                    <Field label="Repetí la contraseña" name="repeated" type="password" autoComplete="new-password" />
                </div>
            </Form>
        </Dialog>
    );
}

function DeactivateUser({ item: user, onClose, onDone }) {
    const deactivate = async () => {
        await api(`/users/${user.id}`, { method: "DELETE" });
        onDone(`Diste de baja a ${user.name}. Ya no puede entrar.`);
    };
    return (
        <Dialog title={`Dar de baja a ${user.name}`} onClose={onClose}>
            <div className="mt-4">
                <ConfirmForm button="Dar de baja" confirm="Sí, quiero dar de baja esta cuenta" onSubmit={deactivate}>
                    Deja de poder entrar en este momento, aunque tenga la app abierta. Sus ventas siguen registradas con su nombre. Desde la app no se puede volver a activar.
                </ConfirmForm>
            </div>
        </Dialog>
    );
}
