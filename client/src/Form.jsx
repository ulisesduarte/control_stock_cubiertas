import { useState } from "react";
import { MONEY_PATTERN } from "./format.js";

const INPUT = "mt-1 block h-13 w-full rounded-md border border-gris bg-white px-3 text-lg";

// formulario que muestra el error del servidor y no deja enviar dos veces.
// onSubmit recibe los campos como objeto, con el name de cada uno
export function Form({ onSubmit, button, danger, className, children }) {
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);

    const submit = async (event) => {
        event.preventDefault(); // sin esto, el navegador recarga la página al enviar el formulario
        const fields = Object.fromEntries(new FormData(event.target));
        setError("");
        setSending(true);
        try {
            await onSubmit(fields);
        } catch (err) {
            setError(err.message);
        }
        setSending(false);
    };

    return (
        <form onSubmit={submit} className={className}>
            {children}
            <p role="alert" className="mt-3 min-h-6 text-alerta">{error}</p>
            <button
                disabled={sending}
                className={`mt-1 w-full rounded-md py-3 text-lg font-semibold text-white disabled:opacity-60 ${danger ? "bg-alerta hover:brightness-90" : "bg-caucho hover:bg-black"}`}
            >
                {sending ? "Un momento…" : button}
            </button>
        </form>
    );
}

export function Field({ label, hint, className = "", ...input }) {
    return (
        <label className={`block ${className}`}>
            {label}
            <input required className={INPUT} {...input} />
            {hint && <span className="mt-1 block text-sm text-gris">{hint}</span>}
        </label>
    );
}

export const IntegerField = (props) => <Field type="number" min="1" step="1" {...props} />;

// texto y no type="number": ahí "80.000" se leería como 80
export const MoneyField = (props) => (
    <Field inputMode="decimal" pattern={MONEY_PATTERN} title="Escribilo así: 80.000 o 80.000,50" autoComplete="off" {...props} />
);

export function Select({ label, options, className = "", ...select }) {
    return (
        <label className={`block ${className}`}>
            {label}
            <select className={INPUT} {...select}>
                {Object.entries(options).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
            </select>
        </label>
    );
}

// para lo que no se puede deshacer: hay que tildar la casilla antes de poder enviarlo
export const ConfirmForm = ({ button, confirm, onSubmit, children }) => (
    <Form button={button} danger onSubmit={onSubmit}>
        <p>{children}</p>
        <label className="mt-3 flex items-center gap-3">
            <input type="checkbox" required className="size-5" /> {confirm}
        </label>
    </Form>
);
