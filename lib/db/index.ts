import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import * as schema from "./schema";

const DATA_DIR = path.join(process.cwd(), "data");
mkdirSync(DATA_DIR, { recursive: true });

const client = createClient({
  url: process.env.DATABASE_URL ?? `file:${path.join(DATA_DIR, "course.db")}`,
});

export const db = drizzle(client, { schema });

let ready: Promise<void> | undefined;

/** Applies pending migrations once per server process. Await before any query. */
export function dbReady() {
  ready ??= migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return ready;
}

export { schema };
