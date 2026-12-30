import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateTime, periodRange } from "../src/dates.js";

test("los períodos se cuentan en hora argentina", () => {
    const night = new Date("2027-01-01T02:30:00Z"); // en Argentina todavía es jueves 31/12, 23:30
    assert.match(formatDateTime(night), /^31\/12\/2026,? 23:30$/);
    assert.deepEqual(periodRange("day", night), { from: "2026-12-31", to: "2026-12-31" });
    assert.deepEqual(periodRange("week", night), { from: "2026-12-28", to: "2026-12-31" });
    assert.deepEqual(periodRange("month", night), { from: "2026-12-01", to: "2026-12-31" });
    // la semana empieza el lunes, también vista desde un domingo, y puede cruzar de año
    assert.equal(periodRange("week", new Date("2027-01-03T15:00:00Z")).from, "2026-12-28");
    assert.equal(periodRange("week", new Date("2027-01-04T15:00:00Z")).from, "2027-01-04");
});
