import { api } from "./api.js";
import { Field, Form } from "./Form.jsx";
import Logo from "./Logo.jsx";
import Tire from "./Tire.jsx";

export default function Login({ notice, onLogin }) {
    return (
        <main className="grid min-h-dvh grid-rows-[13rem_1fr] md:grid-cols-[1.1fr_1fr] md:grid-rows-1">
            <div className="relative overflow-hidden bg-marca">
                <Tire className="absolute top-8 left-1/2 w-[34rem] -translate-x-1/2 md:top-1/2 md:w-[min(46vw,88dvh)] md:-translate-y-1/2" />
            </div>

            <div className="w-full max-w-md justify-self-center px-6 py-10 md:self-center">
                <Logo as="h1" className="text-4xl" />
                <p role="status" className="mt-2 text-lg text-gris">{notice || "Entrá con tu email y tu contraseña."}</p>

                <Form button="Entrar" className="mt-8" onSubmit={async (body) => onLogin(await api("/auth/login", { method: "POST", body }))}>
                    <Field label="Email" name="email" type="email" autoComplete="username" autoFocus />
                    <Field label="Contraseña" name="password" type="password" autoComplete="current-password" className="mt-5" />
                </Form>
            </div>
        </main>
    );
}
