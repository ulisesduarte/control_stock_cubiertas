const ITEM = "block w-full rounded px-4 py-3 text-left hover:bg-taller";

// popover: el navegador abre y cierra el menú solo, también al tocar afuera o con Escape
export default function UserMenu({ user, onChangePassword, onLogout }) {
    const isOwner = user.role === "DUENO";

    return (
        <>
            <button
                popoverTarget="user-menu"
                className="flex w-full items-center gap-3 rounded-md p-2 text-left outline-white hover:bg-white/10 mt-3 md:mt-auto"
            >
                <svg viewBox="0 0 40 40" aria-hidden="true" className={`size-10 shrink-0 rounded-full ${isOwner ? "bg-marca" : "bg-gris"}`}>
                    <g fill="#fff"><circle cx="20" cy="15.5" r="6.5" /><path d="M7.5 34a12.5 10 0 0 1 25 0 20 20 0 0 1-25 0z" /></g>
                </svg>
                <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{user.name}</span>
                    <span className="block text-sm text-white/75">{isOwner ? "Dueño" : "Empleado"}</span>
                </span>
                <svg viewBox="0 0 12 8" aria-hidden="true" className="w-3 shrink-0 rotate-180"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
            </button>
            <div id="user-menu" popover="auto" className="user-menu w-max min-w-52 rounded-md border border-gris/40 bg-white p-1.5 text-lg text-caucho shadow-lg">
                <button popoverTarget="user-menu" popoverTargetAction="hide" onClick={onChangePassword} className={ITEM}>Cambiar contraseña</button>
                <button popoverTarget="user-menu" popoverTargetAction="hide" onClick={onLogout} className={ITEM}>Cerrar sesión</button>
            </div>
        </>
    );
}
