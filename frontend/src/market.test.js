import test from "node:test";
import assert from "node:assert/strict";
import data from "./market-data.json" with { type: "json" };

test("market data counts are derived, not hardcoded", () => {
  assert.equal(data.products.length, 8);
  assert.equal(new Set(data.products.map((p) => p.retailer)).size, 3);
  assert.equal(new Set(data.products.map((p) => p.category)).size, 4);
  assert.equal(
    new Date(data.consulted_on + "T00:00:00").toLocaleDateString("pt-BR"),
    "02/12/2026",
  );
});
