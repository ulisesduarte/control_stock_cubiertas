export const tireSize = (p) => `${p.width}/${p.aspectRatio} R${p.rimSize}`;
export const tireName = (p) => `${p.brand} ${p.model} ${tireSize(p)}`;

// separa en palabras sin acentos ni mayúsculas; "205/55R16" y "205-55-R16" quedan como 205, 55 y 16
const words = (text) =>
    text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
        .replace(/(?<![a-z])r(?=\d)/g, " ")
        .split(/[^a-z0-9]+/).filter(Boolean);

// cada palabra buscada tiene que ser el comienzo de alguna palabra de la cubierta
export const searchTires = (products, query) => {
    const wanted = words(query);
    return products.filter((p) => {
        const own = words(`${p.brand} ${p.model} ${p.sku} ${tireSize(p)}`);
        return wanted.every((word) => own.some((w) => w.startsWith(word)));
    });
};
