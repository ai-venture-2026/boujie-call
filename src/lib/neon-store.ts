import { neon } from "@neondatabase/serverless";
import type { Call, CallStore, Claim } from "./calls";

type Row = {
  id: string;
  tier: string;
  slug: string;
  colorway: string;
  sender_name: string;
  sender_email: string;
  recipient_name: string;
  recipient_email: string;
  note: string;
  token_hash: string | null;
  status: Call["status"];
  created_at: string | Date;
  expires_at: string | Date | null;
  claim: Claim | null;
};

const iso = (value: string | Date) => new Date(value).toISOString();

// A pending Call is stored with NULL hash and expiry and read back as "", as the rest of the flow expects.
const toCall = (r: Row): Call => ({
  id: r.id,
  tier: r.tier,
  slug: r.slug,
  colorway: r.colorway,
  senderName: r.sender_name,
  senderEmail: r.sender_email,
  recipientName: r.recipient_name,
  recipientEmail: r.recipient_email,
  note: r.note,
  tokenHash: r.token_hash ?? "",
  status: r.status,
  createdAt: iso(r.created_at),
  expiresAt: r.expires_at === null ? "" : iso(r.expires_at),
  ...(r.claim && { claim: r.claim }),
});

const SAVE = `insert into calls (id, tier, slug, colorway, sender_name, sender_email, recipient_name, recipient_email, note, token_hash, status, created_at, expires_at, claim)
values ($1, $2, $3, $4, $5, $6, $7, $8, $9, nullif($10, ''), $11, $12, nullif($13, '')::timestamptz, $14::jsonb)
on conflict (id) do update set tier = excluded.tier, slug = excluded.slug, colorway = excluded.colorway, sender_name = excluded.sender_name,
  sender_email = excluded.sender_email, recipient_name = excluded.recipient_name, recipient_email = excluded.recipient_email, note = excluded.note,
  token_hash = excluded.token_hash, status = excluded.status, created_at = excluded.created_at, expires_at = excluded.expires_at, claim = excluded.claim`;

export function neonStore(url: string): CallStore {
  const sql = neon(url);
  return {
    save: async (c) => {
      await sql.query(SAVE, [c.id, c.tier, c.slug, c.colorway, c.senderName, c.senderEmail, c.recipientName, c.recipientEmail, c.note, c.tokenHash, c.status, c.createdAt, c.expiresAt, c.claim ? JSON.stringify(c.claim) : null]);
    },
    byTokenHash: async (hash) => {
      if (!hash) return null;
      const rows = (await sql.query("select * from calls where token_hash = $1", [hash])) as Row[];
      return rows[0] ? toCall(rows[0]) : null;
    },
    // One conditional update: Postgres locks the row, so of two claims at once only one sees status 'sent'.
    claim: async (hash, claim) => {
      if (!hash) return false;
      const rows = await sql.query("update calls set status = 'claimed', claim = $2::jsonb where token_hash = $1 and status = 'sent' returning id", [hash, JSON.stringify(claim)]);
      return rows.length === 1;
    },
    markNotified: async (hash) => {
      if (!hash) return;
      await sql.query("update calls set claim = jsonb_set(claim, '{notified}', 'true') where token_hash = $1 and claim is not null", [hash]);
    },
  };
}
