import type { CallStore } from "./calls";
import { neonStore } from "./neon-store";

// Decision 0001: Calls are stored in Neon Postgres; without DATABASE_URL claiming stays closed.
export function getCallStore(): CallStore | null {
  const url = process.env.DATABASE_URL;
  return url ? neonStore(url) : null;
}
