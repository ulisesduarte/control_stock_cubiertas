import { matches, words } from "./search.js";

export const tireSize = (p) => `${p.width}/${p.aspectRatio} R${p.rimSize}`;
export const tireName = (p) => `${p.brand} ${p.model} ${tireSize(p)}`;

// saca la R del rodado: "205/55R16" y "205-55-R16" quedan como 205, 55 y 16
const tireWords = (text) => words(text.replace(/(?<![a-z])r(?=\d)/gi, " "));

export const searchTires = (products, query) => {
    const wanted = tireWords(query);
    return products.filter((p) => matches(wanted, tireWords(`${p.brand} ${p.model} ${p.sku} ${tireSize(p)}`)));
};
