import fs from "fs";
import mysql from "mysql2/promise";
import "dotenv/config";

export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  ssl: process.env.DB_CA_PATH
    ? {
        ca: fs.readFileSync(process.env.DB_CA_PATH),
        rejectUnauthorized: true,
      }
    : undefined,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

try {
  const conn = await pool.getConnection();
  console.log("Connected to Aiven MySQL!");
  conn.release();
} catch (err) {
  console.error("Aiven MySQL connection failed:", err.message);
}