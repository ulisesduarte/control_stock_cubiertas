import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCustomers } from "../src/customers.js";

const customers = [
    { name: "José Núñez", phone: "11 5555-4444", documentId: "20-30111222-3" },
    { name: "Gomería El 9", phone: "+54 9 11 6666 7777", documentId: null },
    { name: "Flota Sur", phone: null, documentId: "30.500.600" },
];
const find = (query) => searchCustomers(customers, query).map((c) => c.name).join(", ");

test("busca clientes por nombre, teléfono o documento", () => {
    assert.equal(find("jose nun"), "José Núñez");
    assert.equal(find("nuñez josé"), "José Núñez");
    assert.equal(find("1155554444"), "José Núñez");
    assert.equal(find("5555 4444"), "José Núñez");
    assert.equal(find("20301112223"), "José Núñez");
    assert.equal(find("11 6666-7777"), "Gomería El 9");
    assert.equal(find("30500600"), "Flota Sur");
    assert.equal(find("el 9"), "Gomería El 9");
    assert.equal(find("9"), "Gomería El 9"); // un número corto busca solo en el nombre
    assert.equal(find(""), "José Núñez, Gomería El 9, Flota Sur");
    assert.equal(find("sur 555"), "");
});
