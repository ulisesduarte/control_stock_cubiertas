// el dibujo está en public/logo.svg, que también es el ícono de la pestaña
export default function Logo({ as: Tag = "p", className = "" }) {
    return (
        <Tag className={`flex items-center gap-2.5 font-bold whitespace-nowrap ${className}`}>
            <img src="/logo.svg" alt="" className="size-[1.9em]" /> Ruedas Corban
        </Tag>
    );
}
