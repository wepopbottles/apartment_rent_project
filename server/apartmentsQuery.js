const sortColumns = new Map([
  ["price_asc", "price ASC"],
  ["price_desc", "price DESC"],
  ["area_desc", "area DESC"],
]);

function buildApartmentsQuery(filters) {
  const {
    search, minPrice, maxPrice, rooms, sortBy,
    page = 1, limit = 10, north, south, east, west,
  } = filters;

  const hasMapBounds = Boolean(north && south && east && west);
  const conditions = [
    ["title ILIKE", search ? `%${search}%` : search],
    ["price >=", minPrice],
    ["price <=", maxPrice],
    ["rooms =", rooms],
  ].filter(([, value]) => Boolean(value));

  if (hasMapBounds) {
    conditions.push(
      ["lat >=", south],
      ["lat <=", north],
      ["lng >=", west],
      ["lng <=", east],
    );
  }

  const values = conditions.map(([, value]) => value);
  const clauses = [
    "SELECT * FROM apartments WHERE 1=1",
    ...conditions.map(([condition], index) => `AND ${condition} $${index + 1}`),
    `ORDER BY ${sortColumns.get(sortBy) ?? "id DESC"}`,
  ];

  if (!hasMapBounds) {
    const limitNumber = Number(limit);
    clauses.push(`LIMIT $${values.length + 1} OFFSET $${values.length + 2}`);
    values.push(limitNumber, (Number(page) - 1) * limitNumber);
  }

  return { query: clauses.join("\n"), values };
}

module.exports = { buildApartmentsQuery };
