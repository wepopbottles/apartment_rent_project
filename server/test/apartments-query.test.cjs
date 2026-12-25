const assert = require("node:assert/strict");
const { test } = require("node:test");
const { buildApartmentsQuery } = require("../apartmentsQuery");

const base = "SELECT * FROM apartments WHERE 1=1";

function assertQuery(filters, suffix, values) {
  const result = buildApartmentsQuery(filters);
  assert.equal(result.query.trim().replace(/\s+/g, " "), `${base} ${suffix}`);
  assert.deepEqual(result.values, values);
}

test("defaults to newest listings and the first page of ten", () => {
  assertQuery({}, "ORDER BY id DESC LIMIT $1 OFFSET $2", [10, 0]);
});

test("calculates offset from page and limit", () => {
  assertQuery({ page: "3", limit: "4" }, "ORDER BY id DESC LIMIT $1 OFFSET $2", [4, 8]);
});

test("passes search as a pattern parameter", () => {
  assertQuery({ search: "studio" }, "AND title ILIKE $1 ORDER BY id DESC LIMIT $2 OFFSET $3", ["%studio%", 10, 0]);
});

test("combines price and room filters in parameter order", () => {
  assertQuery(
    { minPrice: "0", maxPrice: "900", rooms: "2" },
    "AND price >= $1 AND price <= $2 AND rooms = $3 ORDER BY id DESC LIMIT $4 OFFSET $5",
    ["0", "900", "2", 10, 0],
  );
});

for (const [sortBy, order] of [
  ["price_asc", "price ASC"],
  ["price_desc", "price DESC"],
  ["area_desc", "area DESC"],
  ["unknown", "id DESC"],
]) {
  test(`sort mode ${sortBy} produces ORDER BY ${order}`, () => {
    assertQuery({ sortBy }, `ORDER BY ${order} LIMIT $1 OFFSET $2`, [10, 0]);
  });
}

test("complete map bounds preserve other filters and omit pagination", () => {
  assertQuery(
    { search: "studio", north: "10", south: "0", east: "20", west: "5", page: "3" },
    "AND title ILIKE $1 AND lat >= $2 AND lat <= $3 AND lng >= $4 AND lng <= $5 ORDER BY id DESC",
    ["%studio%", "0", "10", "5", "20"],
  );
});

test("partial map bounds keep ordinary pagination", () => {
  assertQuery(
    { north: "10", south: "0", east: "20", page: "2" },
    "ORDER BY id DESC LIMIT $1 OFFSET $2",
    [10, 10],
  );
});
