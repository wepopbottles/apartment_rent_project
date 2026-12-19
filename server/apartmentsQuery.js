function buildApartmentsQuery(filters) {
    const {
      search,
      minPrice,
      maxPrice,
      rooms,
      sortBy,
      page = 1,
      limit = 10,

      north,
      south,
      east,
      west,
    } = filters;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    const offset = (pageNumber - 1) * limitNumber;

    let query = `
      SELECT *
      FROM apartments
      WHERE 1=1
    `;

    const values = [];

    if (search) {
      values.push(`%${search}%`);

      query += `
        AND title ILIKE
        $${values.length}
      `;
    }

    if (minPrice) {
      values.push(minPrice);

      query += `
        AND price >=
        $${values.length}
      `;
    }

    if (maxPrice) {
      values.push(maxPrice);

      query += `
        AND price <=
        $${values.length}
      `;
    }

    if (rooms) {
      values.push(rooms);

      query += `
        AND rooms =
        $${values.length}
      `;
    }

    if (north && south && east && west) {
      values.push(south);

      query += `
    AND lat >=
    $${values.length}
  `;

      values.push(north);

      query += `
    AND lat <=
    $${values.length}
  `;

      values.push(west);

      query += `
    AND lng >=
    $${values.length}
  `;

      values.push(east);

      query += `
    AND lng <=
    $${values.length}
  `;
    }

    let orderBy = "ORDER BY id DESC";

    if (sortBy === "price_asc") {
      orderBy = "ORDER BY price ASC";
    }

    if (sortBy === "price_desc") {
      orderBy = "ORDER BY price DESC";
    }

    if (sortBy === "area_desc") {
      orderBy = "ORDER BY area DESC";
    }

    if (north && south && east && west) {
      query += `
    ${orderBy}
  `;
    } else {
      query += `
    ${orderBy}
    LIMIT $${values.length + 1}
    OFFSET $${values.length + 2}
  `;

      values.push(limitNumber);
      values.push(offset);
    }

  return { query, values };
}

module.exports = { buildApartmentsQuery };
