// las fechas llegan en UTC y se muestran siempre en hora argentina, esté donde esté la compu
const timeZone = "America/Argentina/Buenos_Aires";
const dateTime = new Intl.DateTimeFormat("es-AR", { timeZone, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

export const formatDateTime = (iso) => dateTime.format(new Date(iso)); // "2026-12-18T02:42:00Z" → 17/12/2026, 23:42

export const PERIODS = { day: "Hoy", week: "Esta semana", month: "Este mes", year: "Este año", custom: "Elegir fechas" };

// desde y hasta de un período, como AAAA-MM-DD (el formato de fechas de Suecia); la semana empieza el lunes
export const periodRange = (period, now = new Date()) => {
    const to = now.toLocaleDateString("sv-SE", { timeZone });
    if (period === "year") return { from: `${to.slice(0, 4)}-01-01`, to };
    if (period === "month") return { from: `${to.slice(0, 8)}01`, to };
    if (period === "day") return { from: to, to };
    const monday = new Date(to);
    monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
    return { from: monday.toISOString().slice(0, 10), to };
};

export const isReversed = ({ from, to }) => Boolean(from && to && from > to);

// las fechas para el pedido al servidor; las vacías no se mandan
export const rangeQuery = ({ from, to }, extra) =>
    new URLSearchParams(Object.entries({ from, to, ...extra }).filter(([, value]) => value)).toString();

// nombre de un período a partir de su primer día: 2026, diciembre de 2026 o Semana del 14/12/2026
export const formatPeriod = (start, group) => {
    const [year, month, day] = start.split("-");
    if (group === "year") return year;
    if (group === "week") return `Semana del ${day}/${month}/${year}`;
    return new Date(start).toLocaleDateString("es-AR", { timeZone: "UTC", month: "long", year: "numeric" });
};
