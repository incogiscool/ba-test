import "server-only";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import * as schema from "./schema";

const DB_FILE = process.env.DATABASE_URL || "local.db";

/**
 * Cache the connection on globalThis so Next.js dev hot-reloads don't open a
 * new SQLite handle on every module reload.
 */
const globalForDb = globalThis as unknown as {
  __sqlite?: Database.Database;
};

function createConnection() {
  const sqlite = new Database(DB_FILE);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return sqlite;
}

const sqlite = globalForDb.__sqlite ?? createConnection();
if (process.env.NODE_ENV !== "production") {
  globalForDb.__sqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });
export { schema };
