import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { requireDbUrl } from "@/lib/env";

declare global { var __mpSql: ReturnType<typeof postgres> | undefined; var __mpDb: ReturnType<typeof drizzle<typeof schema>> | undefined; }

export function getDb() {
  if (globalThis.__mpDb) return globalThis.__mpDb;
  const client = globalThis.__mpSql ?? postgres(requireDbUrl(), { max: 10, idle_timeout: 20 });
  globalThis.__mpSql = client;
  globalThis.__mpDb = drizzle(client, { schema });
  return globalThis.__mpDb;
}
export type Db = ReturnType<typeof getDb>;
