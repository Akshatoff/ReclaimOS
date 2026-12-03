import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __arenaNextJsPostgresqlPool?: Pool;
};

export const pool =
  globalForDb.__arenaNextJsPostgresqlPool ??
  new Pool({
    connectionString: databaseUrl,
    // Supabase's Postgres requires TLS, but issues its cert from a CA that
    // isn't always in Node's default trust store depending on your host.
    // `rejectUnauthorized: false` still encrypts the connection, it just
    // skips validating the cert chain — fine for a hackathon/demo. For a
    // production deploy, use Supabase's provided CA cert instead and set
    // rejectUnauthorized: true.
    ssl: databaseUrl.includes("supabase.com") ? { rejectUnauthorized: false } : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__arenaNextJsPostgresqlPool = pool;
}

export const db = drizzle(pool);
