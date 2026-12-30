import { useState, useSyncExternalStore } from "react";
import Customers from "./Customers.jsx";
import { PasswordDialog } from "./Password.jsx";
import Products from "./Products.jsx";
import Reports from "./Reports.jsx";
import Sales from "./Sales.jsx";
import Sell from "./Sell.jsx";
import Users from "./Users.jsx";

const SECTIONS = [
    { id: "vender", name: "Vender", Page: Sell },
    { id: "ventas", name: "Ventas", Page: Sales },
    { id: "cubiertas", name: "Cubiertas", Page: Products },
    { id: "clientes", name: "Clientes", Page: Customers },
    { id: "reportes", name: "Reportes", Page: Reports, owner: true },
    { id: "usuarios", name: "Usuarios", Page: Users, owner: true },
];

const subscribe = (update) => {
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
};

// la sección abierta va en la dirección (#ventas), así andan el botón de volver y la recarga
const useSection = (sections) => {
    const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1));
    return sections.find((section) => section.id === hash) ?? sections[0];
};

export default function Layout({ user, onSession, onLogout }) {
    // esto solo ordena el menú: el permiso de verdad lo controla el servidor en cada pedido
    const isOwner = user.role === "DUENO";
    const sections = SECTIONS.filter((section) => isOwner || !section.owner);
    const current = useSection(sections);
    const [changingPassword, setChangingPassword] = useState(false);

    return (
        <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
            <header className="flex flex-col bg-caucho p-4 text-white md:sticky md:top-0 md:h-dvh">
                <p className="px-3 text-xl font-bold">Control de cubiertas</p>
                <nav aria-label="Secciones" className="mt-4 flex flex-wrap gap-1 md:mt-8 md:flex-col">
                    {sections.map(({ id, name }) => (
                        <a
                            key={id}
                            href={`#${id}`}
                            aria-current={id === current.id ? "page" : undefined}
                            className="rounded-md px-3 py-2 text-lg outline-franja hover:bg-white/10 aria-[current=page]:bg-franja aria-[current=page]:font-semibold aria-[current=page]:text-caucho"
                        >
                            {name}
                        </a>
                    ))}
                </nav>
                <div className="mt-4 flex items-center justify-between gap-3 px-3 md:mt-auto md:block">
                    <p>
                        {user.name}
                        <span className="block text-sm text-white/70">{isOwner ? "Dueño" : "Empleado"}</span>
                    </p>
                    <div className="flex flex-wrap justify-end gap-2 md:mt-3 md:flex-col">
                        <button onClick={() => setChangingPassword(true)} className="rounded-md px-3 py-2 underline outline-franja hover:bg-white/10">
                            Cambiar contraseña
                        </button>
                        <button onClick={onLogout} className="rounded-md border border-white/40 px-3 py-2 outline-franja hover:bg-white/10">
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            </header>
            {changingPassword && <PasswordDialog onSession={onSession} onClose={() => setChangingPassword(false)} />}

            <main className="min-w-0 p-4 md:p-10">
                <h1 className="text-3xl font-bold">{current.name}</h1>
                <current.Page key={current.id} isOwner={isOwner} />
            </main>
        </div>
    );
}
