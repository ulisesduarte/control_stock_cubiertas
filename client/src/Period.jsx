import { isReversed, periodRange, PERIODS } from "./dates.js";
import { Field, Select } from "./Form.jsx";

export const startPeriod = (period) => ({ period, ...periodRange(period) });

// elegir un período. value es { period, from, to }
export function PeriodPicker({ value, onChange }) {
    const { period, from, to } = value;
    const choose = (next) => onChange(next === "custom" ? { ...value, period: next } : startPeriod(next));

    return (
        <>
            <div className="flex flex-wrap items-end gap-3">
                <Select label="Período" options={PERIODS} value={period} onChange={(e) => choose(e.target.value)} className="w-48" />
                {period === "custom" && <>
                    <Field label="Desde" type="date" required={false} value={from} onChange={(e) => onChange({ ...value, from: e.target.value })} className="w-44" />
                    <Field label="Hasta" type="date" required={false} value={to} onChange={(e) => onChange({ ...value, to: e.target.value })} className="w-44" />
                </>}
            </div>
            {isReversed(value) && <p role="alert" className="mt-3 w-full text-lg text-alerta">La fecha “Desde” tiene que ser anterior a “Hasta”.</p>}
        </>
    );
}

// lo que se muestra mientras no hay datos
export function LoadState({ loading, error, reload }) {
    if (loading) return <p className="mt-6 text-lg text-gris">Cargando…</p>;
    if (!error) return null;
    return (
        <p role="alert" className="mt-6 text-lg text-alerta">
            {error} <button onClick={reload} className="underline">Probar de nuevo</button>
        </p>
    );
}
