import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import * as schema from "./schema";
import { paths } from "../paths";

export type DB = BetterSQLite3Database<typeof schema>;

/** Migrations ship with the app; applied on first connection. */
const migrationsFolder = path.join(process.cwd(), "drizzle");

function open(): DB {
  fs.mkdirSync(path.dirname(paths.db), { recursive: true });
  const sqlite = new Database(paths.db);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder });
  return db;
}

// One connection per process; survives dev-server module reloads.
const globalForDb = globalThis as unknown as { __blogDb?: DB };

export function getDb(): DB {
  return (globalForDb.__blogDb ??= open());
}

export { schema };
