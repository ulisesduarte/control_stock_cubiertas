import { useState } from "react";
import { api } from "./api.js";
import Tire from "./Tire.jsx";

const INPUT = "mt-1 block w-full rounded-md border border-gris bg-white px-3 py-3 text-lg";

export default function Login({ onLogin }) {
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    const submit = async (event) => {
        event.preventDefault(); // sin esto, el navegador recarga la página al enviar el formulario
        const body = Object.fromEntries(new FormData(event.target));
        setError("");
        setSending(true);
        try {
            onLogin(await api("/auth/login", { method: "POST", body }));
        } catch (err) {
            setError(err.message);
            setSending(false);
        }
    };

    return (
        <main className="grid min-h-dvh grid-rows-[13rem_1fr] md:grid-cols-[1.1fr_1fr] md:grid-rows-1">
            <div className="relative overflow-hidden bg-franja">
                <Tire className="absolute top-8 left-1/2 w-[34rem] -translate-x-1/2 md:top-1/2 md:w-[min(46vw,88dvh)] md:-translate-y-1/2" />
            </div>

            <form onSubmit={submit} className="w-full max-w-md justify-self-center px-6 py-10 md:self-center">
                <h1 className="text-4xl font-bold">Control de cubiertas</h1>
                <p className="mt-2 text-lg text-gris">Entrá con tu email y tu contraseña.</p>

                <label className="mt-8 block">
                    Email
                    <input name="email" type="email" autoComplete="username" required autoFocus className={INPUT} />
                </label>
                <label className="mt-5 block">
                    Contraseña
                    <input name="password" type="password" autoComplete="current-password" required className={INPUT} />
                </label>

                <p role="alert" className="mt-4 min-h-6 text-alerta">{error}</p>
                <button disabled={sending} className="mt-2 w-full rounded-md bg-caucho py-3 text-lg font-semibold text-white hover:bg-black disabled:opacity-60">
                    {sending ? "Entrando…" : "Entrar"}
                </button>
            </form>
        </main>
    );
}
