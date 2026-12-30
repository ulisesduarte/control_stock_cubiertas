export const PAYMENTS = { EFECTIVO: "Efectivo", TARJETA: "Tarjeta", TRANSFERENCIA: "Transferencia" };

const pesos = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", trailingZeroDisplay: "stripIfInteger" });
const amount = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2, useGrouping: "always" });

export const formatMoney = (value) => pesos.format(value); // "80000" → $ 80.000
export const formatAmount = (value) => amount.format(value); // "80000" → 80.000, para los campos

// importes escritos a la argentina: 80000, 80.000 o 80.000,50.
// no acepta 80.5: con el punto no se sabe si son miles o centavos
export const MONEY_PATTERN = "\\d+(,\\d{1,2})?|\\d{1,3}(\\.\\d{3})+(,\\d{1,2})?";
export const parseMoney = (text) => Number(text.replaceAll(".", "").replace(",", "."));
