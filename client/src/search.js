// separa un texto en palabras, sin acentos ni mayúsculas
export const words = (text) =>
    text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

// cada palabra buscada tiene que ser el comienzo de alguna de las palabras propias
export const matches = (wanted, own) => wanted.every((word) => own.some((w) => w.startsWith(word)));
