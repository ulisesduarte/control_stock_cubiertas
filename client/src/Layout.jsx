import { useSyncExternalStore } from "react";
import Customers from "./Customers.jsx";
import Products from "./Products.jsx";

const SECTIONS = [
    { id: "vender", name: "Vender", about: "Acá vas a elegir las cubiertas, el cliente y la forma de pago." },
    { id: "ventas", name: "Ventas", about: "Acá vas a ver el historial de ventas." },
    { id: "cubiertas", name: "Cubiertas", Page: Products },
    { id: "clientes", name: "Clientes", Page: Customers },
    { id: "reportes", name: "Reportes", about: "Acá vas a ver la planilla de ventas y crear el Excel.", owner: true },
    { id: "usuarios", name: "Usuarios", about: "Acá vas a crear empleados y darlos de baja.", owner: true },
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

export default function Layout({ user, onLogout }) {
    // esto solo ordena el menú: el permiso de verdad lo controla el servidor en cada pedido
    const isOwner = user.role === "DUENO";
    const sections = SECTIONS.filter((section) => isOwner || !section.owner);
    const current = useSection(sections);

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
                    <button onClick={onLogout} className="rounded-md border border-white/40 px-3 py-2 outline-franja hover:bg-white/10 md:mt-3 md:w-full">
                        Cerrar sesión
                    </button>
                </div>
            </header>

            <main className="min-w-0 p-4 md:p-10">
                <h1 className="text-3xl font-bold">{current.name}</h1>
                {current.Page
                    ? <current.Page key={current.id} isOwner={isOwner} />
                    : <p className="mt-3 max-w-prose text-lg text-gris">{current.about} Esta pantalla todavía no está hecha.</p>}
            </main>
        </div>
    );
}
