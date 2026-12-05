import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { neon } from "@neondatabase/serverless";

// Run from the project root, as npm scripts and the test runner do.
const DIR = join(process.cwd(), "db", "migrations");

// Each file holds one idempotent statement, applied in name order; rerunning is safe.
export async function applyMigrations(url: string): Promise<void> {
  const sql = neon(url);
  for (const file of readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort()) {
    await sql.query(readFileSync(join(DIR, file), "utf8"));
  }
}
