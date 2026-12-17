const { Pool } = require("pg")

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "apartment_rent",
  password: "Т160806vgi",
  port: 5432,
})

module.exports = pool