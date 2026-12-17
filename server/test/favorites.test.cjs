const assert = require("node:assert/strict");
const { once } = require("node:events");
const http = require("node:http");
const { after, before, beforeEach, mock, test } = require("node:test");
const jwt = require("jsonwebtoken");

const userId = 42;
const token = "favorites-test-token";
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

  mock.method(jwt, "verify", (value) => {
    if (value !== token) throw new Error("Invalid test token");
    return { userId };
  });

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

async function expectResponse(method, path, status, body, authorized = true) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: authorized ? { Authorization: `Bearer ${token}` } : {},
  });

  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), body);
  assert.equal(queries.length, 0, "Expected all database queries to run");
}

test("GET /favorites returns apartments for the authenticated user", async () => {
  const apartments = [{ id: 7, title: "Квартира" }];
  queries.push({
    sql: /SELECT apartments\.\*[\s\S]*WHERE favorites\.user_id = \$1/,
    parameters: [userId],
    rows: apartments,
  });

  await expectResponse("GET", "/favorites", 200, apartments);
});

test("POST /favorites/:id checks for duplicates and returns the inserted row", async () => {
  const favorite = { id: 3, user_id: userId, apartment_id: 7 };
  queries.push(
    { sql: /SELECT \* FROM favorites/, parameters: [userId, "7"], rows: [] },
    { sql: /INSERT INTO favorites/, parameters: [userId, "7"], rows: [favorite] },
  );

  await expectResponse("POST", "/favorites/7", 200, favorite);
});

test("POST /favorites/:id rejects an existing favorite without inserting", async () => {
  queries.push({
    sql: /SELECT \* FROM favorites/,
    parameters: [userId, "7"],
    rows: [{ id: 3 }],
  });

  await expectResponse("POST", "/favorites/7", 400, { error: "Already in favorites" });
});

test("DELETE /favorites/:id deletes the user's favorite", async () => {
  queries.push({
    sql: /DELETE FROM favorites[\s\S]*WHERE user_id = \$1[\s\S]*AND apartment_id = \$2/,
    parameters: [userId, "7"],
    rows: [],
  });

  await expectResponse("DELETE", "/favorites/7", 200, { message: "Removed from favorites" });
});

test("all favorites routes require authorization", async () => {
  for (const [method, path] of [
    ["GET", "/favorites"],
    ["POST", "/favorites/7"],
    ["DELETE", "/favorites/7"],
  ]) {
    await expectResponse(method, path, 401, { error: "No token" }, false);
  }
});

test("all favorites routes retain the database error response", async () => {
  for (const [method, path, sql, parameters] of [
    ["GET", "/favorites", /SELECT apartments/, [userId]],
    ["POST", "/favorites/7", /SELECT \* FROM favorites/, [userId, "7"]],
    ["DELETE", "/favorites/7", /DELETE FROM favorites/, [userId, "7"]],
  ]) {
    queries.push({ sql, parameters, error: new Error("Database unavailable") });
    await expectResponse(method, path, 500, { error: "Server error" });
  }
});
