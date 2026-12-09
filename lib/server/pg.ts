import { Pool } from "pg";

/**
 * One shared pool per server process. Next.js reloads modules in development,
 * so the pool lives on globalThis to avoid opening a new pool on every reload.
 */
const globalForPg = globalThis as typeof globalThis & {
  __skylinePool?: Pool;
};

export function getPool(): Pool {
  if (globalForPg.__skylinePool) return globalForPg.__skylinePool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to .env and restart.");
  }

  const pool = new Pool({ connectionString, max: 5 });
  pool.on("error", (error) => {
    console.error("Postgres pool error:", error.message);
  });

  globalForPg.__skylinePool = pool;
  return pool;
}
