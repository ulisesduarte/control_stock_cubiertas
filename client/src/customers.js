import { matches, words } from "./search.js";

export const CUSTOMER_TYPES = { PARTICULAR: "Particular", GOMERIA: "Gomería", FLOTA: "Flota" };

const digits = (text) => (text ?? "").replace(/\D/g, "");

// por nombre, o por teléfono o DNI/CUIT sin importar espacios, puntos o guiones
export const searchCustomers = (customers, query) => {
    const wanted = words(query);
    const number = /[a-z]/i.test(query) ? "" : digits(query);
    return customers.filter((c) =>
        matches(wanted, words(c.name)) ||
        (number.length >= 3 && [c.phone, c.documentId].some((value) => digits(value).includes(number))));
};
