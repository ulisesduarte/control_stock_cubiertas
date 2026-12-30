import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateTime, formatPeriod, periodRange } from "../src/dates.js";

test("los períodos se cuentan en hora argentina", () => {
    const night = new Date("2027-01-01T02:30:00Z"); // en Argentina todavía es jueves 31/12, 23:30
    assert.match(formatDateTime(night), /^31\/12\/2026,? 23:30$/);
    assert.deepEqual(periodRange("day", night), { from: "2026-12-31", to: "2026-12-31" });
    assert.deepEqual(periodRange("week", night), { from: "2026-12-28", to: "2026-12-31" });
    assert.deepEqual(periodRange("month", night), { from: "2026-12-01", to: "2026-12-31" });
    assert.deepEqual(periodRange("year", night), { from: "2026-01-01", to: "2026-12-31" });
    // la semana empieza el lunes, también vista desde un domingo, y puede cruzar de año
    assert.equal(periodRange("week", new Date("2027-01-03T15:00:00Z")).from, "2026-12-28");
    assert.equal(periodRange("week", new Date("2027-01-04T15:00:00Z")).from, "2027-01-04");
});

test("el nombre de un período sale de su primer día, sin correrse al mes anterior", () => {
    assert.equal(formatPeriod("2026-12-01", "month"), "diciembre de 2026");
    assert.equal(formatPeriod("2026-12-14", "week"), "Semana del 14/12/2026");
    assert.equal(formatPeriod("2026-01-01", "year"), "2026");
});
