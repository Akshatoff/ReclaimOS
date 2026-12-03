import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Replaces drizzle.config.json so this can read DATABASE_URL from your .env
// instead of hardcoding a connection string. Delete drizzle.config.json —
// drizzle-kit will use this .ts file instead.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required (set it in .env — see SUPABASE_SETUP.md)");
}

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
