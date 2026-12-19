const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, beforeEach, mock, test } = require("node:test");

const dbPath = require.resolve("../db");
const queries = [];
let server;
let baseUrl;
let previousPool;
let previousPort;

before(async () => {
  previousPool = require.cache[dbPath];
  previousPort = process.env.PORT;
  process.env.PORT = "0";

  require.cache[dbPath] = {
    exports: {
      query(sql, parameters) {
        if (typeof parameters === "function") {
          assert.equal(sql, "SELECT NOW()");
          parameters(null, { rows: [] });
          return;
        }

        const query = queries.shift();
        assert.ok(query, "Unexpected database query");
        assert.match(sql, query.sql);
        assert.deepEqual(parameters, query.parameters);
        return query.error
          ? Promise.reject(query.error)
          : Promise.resolve({ rows: query.rows });
      },
    },
  };

  const createServer = http.createServer;
  const captureServer = mock.method(http, "createServer", (...args) => {
    server = createServer(...args);
    const listen = server.listen.bind(server);
    server.listen = (port, callback) => listen(port, "127.0.0.1", callback);
    return server;
  });

  try {
    require("../server");
    if (!server.listening) await once(server, "listening");
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  } finally {
    captureServer.mock.restore();
  }
});

beforeEach(() => {
  queries.length = 0;
});

after(async () => {
  if (server?.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (previousPool) require.cache[dbPath] = previousPool;
  else delete require.cache[dbPath];
  if (previousPort === undefined) delete process.env.PORT;
  else process.env.PORT = previousPort;
  mock.restoreAll();
});

async function expectApartments(queryString, sql, parameters) {
  const rows = [{ id: 42, title: "Apartment" }];
  queries.push({ sql, parameters, rows });
  const response = await fetch(`${baseUrl}/apartments${queryString}`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), rows);
  assert.equal(queries.length, 0);
}

test("GET /apartments uses default order and pagination", async () => {
  await expectApartments("", /ORDER BY id DESC\s+LIMIT \$1\s+OFFSET \$2/, [10, 0]);
});

test("GET /apartments keeps filter parameters in order and paginates", async () => {
  await expectApartments(
    "?search=studio&minPrice=100&maxPrice=500&rooms=2&sortBy=price_asc&page=3&limit=4",
    /title ILIKE\s+\$1\s+AND price >=\s+\$2\s+AND price <=\s+\$3\s+AND rooms =\s+\$4\s+ORDER BY price ASC\s+LIMIT \$5\s+OFFSET \$6/,
    ["%studio%", "100", "500", "2", 4, 8],
  );
});

test("GET /apartments with map bounds skips pagination", async () => {
  await expectApartments(
    "?north=55&south=54&east=38&west=37&sortBy=area_desc",
    /lat >=\s+\$1\s+AND lat <=\s+\$2\s+AND lng >=\s+\$3\s+AND lng <=\s+\$4\s+ORDER BY area DESC\s*$/,
    ["54", "55", "37", "38"],
  );
});
