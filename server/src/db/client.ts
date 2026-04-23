import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@prisma/client";

import { config } from "../config.js";

declare global {
  // eslint-disable-next-line no-var
  var __promptHarnessPrisma__: PrismaClient | undefined;
}

export function createPrismaClient(databaseUrl = config.DATABASE_URL) {
  const adapter = new PrismaBetterSqlite3({
    url: databaseUrl,
  });

  return new PrismaClient({
    adapter,
  });
}

export const prisma =
  globalThis.__promptHarnessPrisma__ ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__promptHarnessPrisma__ = prisma;
}
