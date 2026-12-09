// Applies every SQL file in db/migrations in name order.
// Usage: node --env-file=.env scripts/db-migrate.mjs
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

const directory = path.join(process.cwd(), "db", "migrations");
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set. Add it to .env and retry.");
  process.exit(1);
}

const files = (await readdir(directory))
  .filter((name) => name.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.log("No migrations found in db/migrations.");
  process.exit(0);
}

const client = new Client({ connectionString });
await client.connect();

try {
  for (const name of files) {
    const sql = await readFile(path.join(directory, name), "utf8");
    try {
      await client.query("begin");
      await client.query(sql);
      await client.query("commit");
      console.log(`applied ${name}`);
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
  }
} finally {
  await client.end();
}
