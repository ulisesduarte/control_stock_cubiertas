import { useEffect, useState } from "react";
import { api } from "./api.js";
import { Field } from "./Form.jsx";

// pantalla con lista, buscador (si se le pasa search) y ventanas para cargar y administrar.
// List, New y Manage son los componentes propios de cada sección
export default function ListPage({ path, search, searchLabel, placeholder, notFound, empty, addLabel, isOwner, List, New, Manage }) {
    const [items, setItems] = useState(null);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(null); // null, "new" o lo que se está administrando
    const [done, setDone] = useState("");

    const load = async () => {
        setError("");
        try {
            setItems(await api(path));
        } catch (err) {
            setError(err.message);
        }
    };
    useEffect(() => { load(); }, []);

    const openDialog = (what) => {
        setDone("");
        setOpen(what);
    };
    const close = () => setOpen(null);
    const finish = (message) => {
        close();
        setDone(message);
        load();
    };

    const found = items && search ? search(items, query) : items;

    return (
        <>
            <div className="mt-5 flex flex-wrap items-end gap-3">
                {search && <Field label={searchLabel} type="search" required={false} placeholder={placeholder} value={query} onChange={(e) => setQuery(e.target.value)} className="min-w-60 flex-1" />}
                {addLabel && (
                    <button onClick={() => openDialog("new")} className="rounded-md bg-caucho px-5 py-3 text-lg font-semibold text-white hover:bg-black">{addLabel}</button>
                )}
            </div>
            <p role="status" className={done && "mt-4 rounded-md bg-caucho px-4 py-3 text-lg text-white"}>{done}</p>

            {error && (
                <p role="alert" className="mt-6 text-lg text-alerta">
                    {error} <button onClick={load} className="underline">Probar de nuevo</button>
                </p>
            )}
            {!items && !error && <p className="mt-6 text-lg text-gris">Cargando…</p>}
            {found?.length === 0 && (
                <p className="mt-6 text-lg text-gris">
                    {items.length > 0 ? `Nada coincide con “${query}”. ${notFound}` : `${empty}${addLabel ? ` Empezá con “${addLabel}”.` : ""}`}
                </p>
            )}
            {found?.length > 0 && <List items={found} isOwner={isOwner} onOpen={openDialog} />}

            {open === "new" && <New onClose={close} onDone={finish} />}
            {open?.id && <Manage item={open} isOwner={isOwner} onClose={close} onDone={finish} />}
        </>
    );
}
