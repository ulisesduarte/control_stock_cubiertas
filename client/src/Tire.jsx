// una cubierta sin llanta, como las que se venden, con la marca y la medida escritas en el costado
export default function Tire({ className }) {
    return (
        <div className={className} aria-hidden="true">
            <svg viewBox="0 0 600 600" className="block w-full motion-safe:animate-rodar">
                <defs>
                    <path id="costado" d="M300 300m-203 0a203 203 0 1 1 406 0a203 203 0 1 1-406 0" />
                </defs>
                <g fill="none">
                    <circle cx="300" cy="300" r="290" stroke="var(--color-caucho)" strokeWidth="18" strokeDasharray="22 8.37" />
                    <circle cx="300" cy="300" r="213" stroke="var(--color-caucho)" strokeWidth="140" />
                    <circle cx="300" cy="300" r="268" stroke="#444444" strokeWidth="3" />
                    <circle cx="300" cy="300" r="180" stroke="#444444" strokeWidth="3" />
                    <circle cx="300" cy="300" r="156" stroke="#444444" strokeWidth="10" />
                </g>
                <g fill="#fff" fontWeight="700" fontSize="62">
                    <text><textPath href="#costado" startOffset="25%" textAnchor="middle">Ruedas Corban</textPath></text>
                    <text><textPath href="#costado" startOffset="75%" textAnchor="middle">205/55 R16</textPath></text>
                </g>
            </svg>
        </div>
    );
}
