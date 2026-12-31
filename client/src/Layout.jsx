import { useState, useSyncExternalStore } from "react";
import Customers from "./Customers.jsx";
import Logo from "./Logo.jsx";
import { PasswordDialog } from "./Password.jsx";
import Products from "./Products.jsx";
import Reports from "./Reports.jsx";
import Sales from "./Sales.jsx";
import Sell from "./Sell.jsx";
import UserMenu from "./UserMenu.jsx";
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

// al elegir una sección, el menú del celular se cierra y la pantalla nueva arranca desde arriba
const closeMenu = (event) => {
    event.currentTarget.closest("[popover]").hidePopover();
    window.scrollTo(0, 0);
};

export default function Layout({ user, onSession, onLogout }) {
    // esto solo ordena el menú: el permiso de verdad lo controla el servidor en cada pedido
    const isOwner = user.role === "DUENO";
    const sections = SECTIONS.filter((section) => isOwner || !section.owner);
    const current = useSection(sections);
    const [changingPassword, setChangingPassword] = useState(false);

    return (
        <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
            <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 bg-caucho px-4 text-white md:h-dvh md:flex-col md:items-stretch md:p-4">
                <Logo className="md:px-2 md:text-xl" />
                <button popoverTarget="menu" className="flex h-10 items-center gap-2.5 rounded-md bg-marca px-3 font-semibold outline-white md:hidden">
                    <span><span className="sr-only">Menú: </span>{current.name}</span>
                    <svg viewBox="0 0 16 12" aria-hidden="true" className="w-4 shrink-0"><path d="M0 1h16M0 6h16M0 11h16" stroke="currentColor" strokeWidth="2" /></svg>
                </button>
                {/* en el celular es un desplegable; en la compu, la columna de siempre */}
                <div id="menu" popover="auto" className="inset-x-0 top-14 bottom-auto m-0 max-h-[calc(100dvh-3.5rem)] w-full overflow-auto bg-caucho p-4 pt-1 text-white backdrop:top-14 backdrop:bg-black/50 md:static md:flex md:max-h-none md:flex-1 md:flex-col md:p-0">
                    <nav aria-label="Secciones" className="flex flex-col gap-1 md:mt-8">
                        {sections.map(({ id, name }) => (
                            <a
                                key={id}
                                href={`#${id}`}
                                onClick={closeMenu}
                                aria-current={id === current.id ? "page" : undefined}
                                className="rounded-md px-3 py-2 text-lg outline-white hover:bg-white/10 aria-[current=page]:bg-marca aria-[current=page]:font-semibold"
                            >
                                {name}
                            </a>
                        ))}
                    </nav>
                    <UserMenu user={user} onChangePassword={() => setChangingPassword(true)} onLogout={onLogout} />
                </div>
            </header>

            <main className="min-w-0 px-4 pb-4 md:p-10">
                <h1 className="sr-only text-3xl font-bold md:not-sr-only">{current.name}</h1>
                <current.Page key={current.id} isOwner={isOwner} />
            </main>
            {changingPassword && <PasswordDialog onSession={onSession} onClose={() => setChangingPassword(false)} />}
        </div>
    );
}
