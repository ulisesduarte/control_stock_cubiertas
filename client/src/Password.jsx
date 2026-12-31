import { useState } from "react";
import { api } from "./api.js";
import Dialog from "./Dialog.jsx";
import { Field, Form } from "./Form.jsx";
import Logo from "./Logo.jsx";

// onDone recibe la sesión nueva: al cambiar la contraseña, la anterior deja de servir
function PasswordForm({ currentLabel, onDone }) {
    const submit = async ({ repeated, ...body }) => {
        if (body.password !== repeated) throw new Error("Las dos contraseñas nuevas no son iguales. Escribilas de nuevo.");
        if (body.password === body.current) throw new Error("La contraseña nueva tiene que ser distinta de la actual.");
        onDone(await api("/auth/password", { method: "POST", body }));
    };
    return (
        <Form button="Cambiar contraseña" onSubmit={submit} className="mt-5">
            <div className="space-y-4">
                <Field label={currentLabel} name="current" type="password" autoComplete="current-password" />
                <Field label="Contraseña nueva" name="password" type="password" minLength="8" hint="8 caracteres como mínimo" autoComplete="new-password" />
                <Field label="Repetí la contraseña nueva" name="repeated" type="password" autoComplete="new-password" />
            </div>
        </Form>
    );
}

// se abre desde el menú de usuario
export function PasswordDialog({ onSession, onClose }) {
    const [done, setDone] = useState(false);
    const finish = (session) => {
        onSession(session);
        setDone(true);
    };
    return (
        <Dialog title="Cambiar contraseña" onClose={onClose}>
            {done
                ? <p role="status" className="mt-5 rounded-md bg-caucho px-4 py-3 text-lg text-white">Cambiaste tu contraseña. Si tenías la app abierta en otro lado, ahí se cerró tu sesión.</p>
                : <PasswordForm currentLabel="Contraseña actual" onDone={finish} />}
        </Dialog>
    );
}

// primer ingreso con una contraseña temporal: no se pasa de acá hasta elegir una propia
export function FirstPassword({ user, onSession, onLogout }) {
    return (
        <main className="mx-auto w-full max-w-md px-6 py-10">
            <Logo className="text-2xl" />
            <h1 className="mt-8 text-3xl font-bold">Elegí tu contraseña</h1>
            <p className="mt-2 text-lg text-gris">Hola, {user.name}. Entraste con una contraseña temporal. Elegí una que sepas solo vos para empezar a usar la app.</p>
            <PasswordForm currentLabel="Contraseña temporal" onDone={onSession} />
            <button onClick={onLogout} className="mt-3 w-full rounded-md border border-gris py-3 text-lg hover:bg-white">Cerrar sesión</button>
        </main>
    );
}
