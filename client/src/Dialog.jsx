import { useEffect, useRef } from "react";

// ventana sobre la pantalla; se cierra con el botón o con Escape
export default function Dialog({ title, onClose, children }) {
    const ref = useRef(null);
    useEffect(() => {
        if (!ref.current.open) ref.current.showModal();
        ref.current.querySelector("input")?.focus(); // si no, el foco queda en “Cerrar”
    }, []);
    // Escape: se cierra acá, porque el aviso "close" del navegador puede llegar tarde y cerrar la ventana siguiente
    const cancel = (event) => {
        event.preventDefault();
        onClose();
    };

    return (
        <dialog ref={ref} onCancel={cancel} onClose={onClose} aria-labelledby="dialog-title" className="m-auto w-[min(34rem,calc(100vw-1.5rem))] rounded-lg bg-white p-5 text-caucho backdrop:bg-black/60 md:p-7">
            <div className="flex items-start justify-between gap-4">
                <h2 id="dialog-title" className="text-2xl font-bold">{title}</h2>
                <button type="button" onClick={onClose} className="rounded-md border border-gris px-3 py-1.5 hover:bg-taller">Cerrar</button>
            </div>
            {children}
        </dialog>
    );
}

// parte de una ventana que se abre y se cierra.
// name compartido: al abrir una, el navegador cierra la otra
export function Section({ title, open, children }) {
    return (
        <details name="section" open={open}>
            <summary className="cursor-pointer py-3 text-lg font-semibold">{title}</summary>
            <div className="pb-5">{children}</div>
        </details>
    );
}
