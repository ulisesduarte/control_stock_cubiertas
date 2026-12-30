import { api, getSession } from "./api.js";
import Dialog from "./Dialog.jsx";
import { ConfirmForm, Field, Form } from "./Form.jsx";
import ListPage from "./ListPage.jsx";

const MANAGE = { password: TemporaryPassword, deactivate: DeactivateUser, reactivate: ReactivateUser };
const ManageUser = (props) => {
    const Action = MANAGE[props.item.action];
    return <Action {...props} />;
};

export default function Users() {
    return <ListPage path="/users" addLabel="Crear empleado" List={UserList} New={NewUser} Manage={ManageUser} />;
}

function UserList({ items, onOpen }) {
    const me = getSession().user.id;
    const button = (user, action, text, label) => (
        <button onClick={() => onOpen({ ...user, action })} aria-label={`${label} ${user.name}`} className="rounded-md border border-gris px-4 py-2 hover:bg-taller">{text}</button>
    );
    return (
        <ul className="mt-6 rounded-lg bg-white">
            {items.map((u) => (
                <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-taller p-4 first:border-0">
                    <div className="min-w-0 wrap-anywhere">
                        <span className={`block text-xl font-bold ${u.active ? "" : "text-gris"}`}>{u.name}</span>
                        {u.role === "DUENO" ? "Dueño" : "Empleado"}
                        <span className="block text-sm text-gris">{u.email}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {u.id === me && <span className="text-gris">Tu cuenta</span>}
                        {!u.active && <span className="mr-2 text-alerta">Sin acceso</span>}
                        {!u.active && button(u, "reactivate", "Reactivar", "Reactivar a")}
                        {u.active && u.id !== me && button(u, "password", "Nueva contraseña", "Nueva contraseña para")}
                        {u.active && u.id !== me && button(u, "deactivate", "Dar de baja", "Dar de baja a")}
                    </div>
                </li>
            ))}
        </ul>
    );
}

// se muestra una sola vez: el servidor guarda solo el hash
const temporaryMessage = (start, { name, temporaryPassword }) => (
    <>
        {start} <strong className="text-xl select-all">{temporaryPassword}</strong>
        <span className="block">Pasásela a {name}: cuando entre, va a elegir la suya. Anotala ahora, porque no se vuelve a mostrar.</span>
    </>
);

function NewUser({ onClose, onDone }) {
    const submit = async (body) => {
        const user = await api("/users", { method: "POST", body }).catch((err) => {
            // 409 = el email ya existe; puede ser de alguien dado de baja
            throw err.status === 409 ? new Error("Ya hay una cuenta con ese email, quizás una sin acceso. Buscala en la lista y reactivala, o usá otro email.") : err;
        });
        onDone(temporaryMessage(`Creaste la cuenta de ${user.name}. Su contraseña temporal es`, user));
    };
    return (
        <Dialog title="Crear empleado" onClose={onClose}>
            <Form button="Crear empleado" onSubmit={submit} className="mt-5">
                <div className="space-y-4">
                    <Field label="Nombre" name="name" minLength="3" autoComplete="off" />
                    <Field label="Email" name="email" type="email" pattern="[^@\s]+@[^@\s]+\.[^@\s]+" title="Escribilo así: nombre@correo.com" hint="Lo va a usar para entrar" autoComplete="off" />
                </div>
                <p className="mt-4">La app te va a mostrar una contraseña temporal para que se la pases.</p>
            </Form>
        </Dialog>
    );
}

function TemporaryPassword({ item, onClose, onDone }) {
    const submit = async () => {
        const user = await api(`/users/${item.id}/temporary-password`, { method: "POST" });
        onDone(temporaryMessage(`La contraseña temporal de ${user.name} es`, user));
    };
    return (
        <Dialog title={`Nueva contraseña para ${item.name}`} onClose={onClose}>
            <Form button="Crear contraseña temporal" onSubmit={submit} className="mt-4">
                <p>Para cuando se la olvidó. La contraseña que usa ahora deja de servir y, si tiene la app abierta, se le cierra la sesión.</p>
            </Form>
        </Dialog>
    );
}

function ReactivateUser({ item: user, onClose, onDone }) {
    const reactivate = async () => {
        await api(`/users/${user.id}/reactivate`, { method: "POST" });
        onDone(`Reactivaste la cuenta de ${user.name}. Si no se acuerda de su contraseña, tocá “Nueva contraseña”.`);
    };
    return (
        <Dialog title={`Reactivar a ${user.name}`} onClose={onClose}>
            <Form button="Reactivar" onSubmit={reactivate} className="mt-4">
                <p>Va a poder entrar de nuevo con su email y la contraseña que tenía.</p>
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
                    Deja de poder entrar en este momento, aunque tenga la app abierta. Sus ventas siguen registradas con su nombre. Podés reactivar la cuenta cuando quieras.
                </ConfirmForm>
            </div>
        </Dialog>
    );
}
