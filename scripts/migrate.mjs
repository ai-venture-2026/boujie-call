import { applyMigrations } from "../src/lib/migrations.ts";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL to the Neon branch to migrate.");
  process.exit(1);
}
await applyMigrations(url);
console.log("Migrations applied.");
