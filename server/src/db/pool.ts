import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL!;
const needsSsl =
  /sslmode=(require|prefer|no-verify)/i.test(connectionString) ||
  ["require", "prefer", "no-verify"].includes(
    (process.env.PGSSLMODE ?? "").toLowerCase()
  ) ||
  connectionString.includes("render.com");

export const pool = new Pool({
  connectionString,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});
