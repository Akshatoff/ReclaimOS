// src/db/index.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

const globalForDb = globalThis as typeof globalThis & {
  __db?: ReturnType<typeof createDb>;
};

function createDb() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required');
  }
  return drizzle(new Pool({ connectionString: databaseUrl }));
}

export function getDb() {
  globalForDb.__db ??= createDb();
  return globalForDb.__db;
}

// Backwards-compatible proxy (optional)
export const db = new Proxy({} as any, {
  get: (_, prop) => (getDb() as any)[prop],
});   