import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAmount, MONEY_PATTERN, parseMoney } from "../src/format.js";
import { searchTires } from "../src/tires.js";

const tires = [
    { sku: "A1", brand: "Michelin", model: "Primacy 4", width: 205, aspectRatio: 55, rimSize: 16 },
    { sku: "B2", brand: "Pirelli", model: "Cinturato P1", width: 195, aspectRatio: 65, rimSize: 15 },
    { sku: "C3", brand: "Fate", model: "Prestivá", width: 205, aspectRatio: 60, rimSize: 16 },
];
const find = (query) => searchTires(tires, query).map((t) => t.sku).join(" ");

test("busca por medida, marca o modelo, como lo escriba la persona", () => {
    for (const query of ["205/55 R16", "205 55 16", "205/55r16", "205-55-R16", "michelin 205", "PRIMACY"]) assert.equal(find(query), "A1", query);
    assert.equal(find("205"), "A1 C3");
    assert.equal(find("r16"), "A1 C3");
    assert.equal(find("prestiva"), "C3"); // sin acento
    assert.equal(find("p1"), "B2");
    assert.equal(find("  "), "A1 B2 C3");
    assert.equal(find("michelin 195"), "");
});

test("los importes con punto de miles no se confunden con decimales", () => {
    const valid = (text) => new RegExp(`^(?:${MONEY_PATTERN})$`, "v").test(text);
    for (const [text, value] of [["80000", 80000], ["80.000", 80000], ["1.250.000,5", 1250000.5], ["80000,50", 80000.5], ["0", 0]]) {
        assert.ok(valid(text), text);
        assert.equal(parseMoney(text), value);
        assert.equal(parseMoney(formatAmount(value)), value); // editar sin tocar no cambia el importe
        assert.ok(valid(formatAmount(value)));
    }
    for (const text of ["80.5", "80.00", "80,000", "8.0000", "-5", "$80", ""]) assert.ok(!valid(text), text);
});
