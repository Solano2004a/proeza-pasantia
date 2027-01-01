const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: "localhost",
  port: 3306,
  user: "root",
  password: "Proeza@77917169",
  database: "proeza",
  waitForConnections: true,
  connectionLimit: 10,
  // Return DATE / TIMESTAMP columns as plain strings ('2025-01-31')
  // instead of JS Date objects (avoids timezone shifts in the JSON output).
  dateStrings: true,
});

/**
 * Runs `fn(conn)` inside a transaction.
 * Commits if it resolves, rolls back if it throws.
 */
async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { pool, withTransaction, wrap };
