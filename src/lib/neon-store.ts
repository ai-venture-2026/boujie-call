import { neon } from "@neondatabase/serverless";
import type { Call, CallStore, Claim, Credit, Piece } from "./calls";

type Stamp = string | Date | null;
type Row = {
  id: string;
  tier: string;
  pieces: Piece[];
  sender_name: string;
  sender_email: string;
  recipient_name: string;
  recipient_email: string;
  recipient_phone: string;
  note: string;
  token_hash: string | null;
  status: Call["status"];
  created_at: Stamp;
  sent_at: Stamp;
  expires_at: Stamp;
  delivered_at: Stamp;
  reminded_at: Stamp;
  nudged_at: Stamp;
  order_id: string;
  paid_cents: number;
  claim: Claim | null;
  credit: Credit | null;
};

// Dates that have not happened are NULL in Postgres and "" in a Call, as the rest of the flow expects.
const iso = (value: Stamp) => (value === null ? "" : new Date(value).toISOString());

const toCall = (r: Row): Call => ({
  id: r.id,
  tier: r.tier,
  pieces: r.pieces,
  senderName: r.sender_name,
  senderEmail: r.sender_email,
  recipientName: r.recipient_name,
  recipientEmail: r.recipient_email,
  recipientPhone: r.recipient_phone,
  note: r.note,
  tokenHash: r.token_hash ?? "",
  status: r.status,
  createdAt: iso(r.created_at),
  sentAt: iso(r.sent_at),
  expiresAt: iso(r.expires_at),
  deliveredAt: iso(r.delivered_at),
  remindedAt: iso(r.reminded_at),
  nudgedAt: iso(r.nudged_at),
  orderId: r.order_id,
  paidCents: r.paid_cents,
  ...(r.claim && { claim: r.claim }),
  ...(r.credit && { credit: r.credit }),
});

const COLUMNS = ["id", "tier", "pieces", "sender_name", "sender_email", "recipient_name", "recipient_email", "recipient_phone", "note", "token_hash", "status", "created_at", "sent_at", "expires_at", "delivered_at", "reminded_at", "nudged_at", "order_id", "paid_cents", "claim", "credit"];
const UPDATED = COLUMNS.slice(1);
const SAVE = `insert into calls (${COLUMNS.join(", ")})
values ($1, $2, $3::jsonb, $4, $5, $6, $7, $8, $9, nullif($10, ''), $11, $12, nullif($13, '')::timestamptz, nullif($14, '')::timestamptz,
  nullif($15, '')::timestamptz, nullif($16, '')::timestamptz, nullif($17, '')::timestamptz, $18, $19, $20::jsonb, $21::jsonb)
on conflict (id) do update set (${UPDATED.join(", ")}) = (${UPDATED.map((c) => `excluded.${c}`).join(", ")})`;

const json = (value: unknown) => (value === undefined ? null : JSON.stringify(value));

// Only these fields may be written by update(), each to its own column and type.
const PROGRESS = { deliveredAt: "delivered_at = nullif($?, '')::timestamptz", remindedAt: "reminded_at = nullif($?, '')::timestamptz", nudgedAt: "nudged_at = nullif($?, '')::timestamptz", claim: "claim = $?::jsonb", credit: "credit = $?::jsonb" } as const;

export function neonStore(url: string): CallStore {
  const sql = neon(url);
  const one = async (query: string, params: unknown[]) => ((await sql.query(query, params)) as Row[])[0] ?? null;
  return {
    save: async (c) => {
      await sql.query(SAVE, [c.id, c.tier, json(c.pieces), c.senderName, c.senderEmail, c.recipientName, c.recipientEmail, c.recipientPhone, c.note, c.tokenHash, c.status, c.createdAt, c.sentAt, c.expiresAt, c.deliveredAt, c.remindedAt, c.nudgedAt, c.orderId, c.paidCents, json(c.claim), json(c.credit)]);
    },
    byId: async (id) => {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
      const row = await one("select * from calls where id = $1", [id]);
      return row && toCall(row);
    },
    byTokenHash: async (hash) => {
      if (!hash) return null;
      const row = await one("select * from calls where token_hash = $1", [hash]);
      return row && toCall(row);
    },
    // Each change of status is one conditional update: Postgres locks the row, so of two at once only one matches.
    markSent: async (id, p) => {
      const rows = await sql.query(
        "update calls set status = 'sent', token_hash = $2, sent_at = $3::timestamptz, expires_at = $4::timestamptz, order_id = $5, paid_cents = $6 where id = $1 and status = 'pending' returning id",
        [id, p.tokenHash, p.sentAt, p.expiresAt, p.orderId, p.paidCents],
      );
      return rows.length === 1;
    },
    claim: async (hash, claim, now) => {
      if (!hash) return false;
      const rows = await sql.query("update calls set status = 'claimed', claim = $2::jsonb where token_hash = $1 and status = 'sent' and expires_at > $3::timestamptz returning id", [hash, JSON.stringify(claim), now.toISOString()]);
      return rows.length === 1;
    },
    expire: async (id, now) => {
      const rows = await sql.query("update calls set status = 'expired' where id = $1 and status = 'sent' and expires_at <= $2::timestamptz returning id", [id, now.toISOString()]);
      return rows.length === 1;
    },
    update: async (id, progress) => {
      const keys = (Object.keys(progress) as (keyof typeof PROGRESS)[]).filter((k) => k in PROGRESS);
      if (!keys.length) return;
      const sets = keys.map((k, i) => PROGRESS[k].replace("$?", `$${i + 2}`));
      const values = keys.map((k) => (k === "claim" || k === "credit" ? json(progress[k]) : progress[k]));
      await sql.query(`update calls set ${sets.join(", ")} where id = $1`, [id, ...values]);
    },
    due: async () => {
      const rows = (await sql.query(
        "select * from calls where status = 'sent' or (status = 'expired' and coalesce((credit ->> 'emailed')::boolean, false) = false) or (status = 'claimed' and coalesce((claim ->> 'notified')::boolean, false) = false)",
      )) as Row[];
      return rows.map(toCall);
    },
  };
}
