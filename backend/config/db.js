import pg from "pg";
import constant from "./constant.js";

// COUNT(*) and BIGINT ids come back as numbers instead of strings
pg.types.setTypeParser(pg.types.builtins.INT8, (value) => parseInt(value, 10));
// DATE (date_of_birth) stays "YYYY-MM-DD": as a JS Date at Indian midnight it would reach the app as the day before
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

// Hosted database: DATABASE_URL (add ?sslmode=require if the host needs SSL). Local database: the DB_* values
const connection = process.env.DATABASE_URL
  ? { connectionString: process.env.DATABASE_URL }
  : {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };

// Every connection uses this time zone, so NOW() and CURRENT_DATE are in Indian time
const db = new pg.Pool({ ...connection, options: `-c TimeZone=${constant.DB_TIME_ZONE}` });

// A dropped idle connection must not crash the server; the pool opens a new one on the next query
db.on("error", (error) => {
  console.error("Database connection error:", error.message);
});

// Usage:
//   const result = await db.query("SELECT * FROM users WHERE email = $1", [email]);
//   result.rows      → array of rows
//   result.rowCount  → how many rows were returned / changed
export default db;
