import { createHash, createHmac } from "node:crypto";
import { SITE_URL } from "./content";

// The sender picks the pieces; the receiver picks each piece's colour and size when claiming (owner, 2026-12-10).
// colorway is only on gifts sent before that change, when the sender chose it.
export type Piece = { slug: string; colorway?: string };
export type Address = { name: string; line1: string; line2: string; city: string; state: string; zip: string };
// colorways and sizes line up with the Call's pieces (colorways is missing on claims made before 2026-12-10). orderId is the Shopify order made on claim, or "manual" when the
// owner must make it by hand. notified stays false until the owner email goes out, so the daily job resends it.
// extras holds the robe and slipper sizes by name; it is missing on claims made before 2026-12-17.
export type Claim = { colorways?: string[]; sizes: string[]; extras?: Record<string, string>; address: Address; claimedAt: string; notified: boolean; orderId?: string };
// Store credit for an unclaimed Call. The code itself is never stored: creditCode() rebuilds it from the Call id.
// The colour a claimed piece ships in: the receiver's choice, or the sender's on gifts sent before 2026-12-10.
export const pieceColour = (call: { pieces: Piece[]; claim?: Claim }, i: number) => call.claim?.colorways?.[i] ?? call.pieces[i]?.colorway ?? "";
export type Credit = { giftCardId: string; issuedAt: string; emailed: boolean };

// See docs/decisions/0001 and 0002: delivery goes through named channels, storage through CallStore.
export type Call = {
  id: string;
  tier: string;
  pieces: Piece[];
  senderName: string;
  senderEmail: string;
  recipientName: string;
  recipientEmail: string;
  // +1 and 10 digits, or "" for Calls saved before phones were asked.
  recipientPhone: string;
  note: string;
  tokenHash: string;
  // pending: saved by the sender, waiting for payment; no link exists yet.
  status: "pending" | "sent" | "claimed" | "expired";
  createdAt: string;
  // The dates below are "" until they happen.
  sentAt: string;
  expiresAt: string;
  deliveredAt: string;
  remindedAt: string;
  nudgedAt: string;
  // The paid Shopify order and what it charged, set when payment confirms.
  orderId: string;
  paidCents: number;
  claim?: Claim;
  credit?: Credit;
};

export type Paid = { tokenHash: string; sentAt: string; expiresAt: string; orderId: string; paidCents: number };
export type Progress = Partial<Pick<Call, "deliveredAt" | "remindedAt" | "nudgedAt" | "claim" | "credit">>;

export type CallStore = {
  save(call: Call): Promise<void>;
  byId(id: string): Promise<Call | null>;
  byTokenHash(hash: string): Promise<Call | null>;
  // pending to sent, once: a repeated payment webhook must not send a second link.
  markSent(id: string, paid: Paid): Promise<boolean>;
  // Must succeed only while the Call is "sent" and unexpired, so two claims cannot both win.
  claim(hash: string, claim: Claim, now: Date): Promise<boolean>;
  // sent to expired, once, and only after expiresAt, so a claim and the expiry cannot both win.
  expire(id: string, now: Date): Promise<boolean>;
  update(id: string, progress: Progress): Promise<void>;
  // Every Call the daily job may still have work for.
  due(): Promise<Call[]>;
};

const DAY = 24 * 60 * 60 * 1000;
// The owner's rules, 2026-12-08: 90 days to claim, a reminder after 48 hours, the sender told on day 75.
export const RULES = { claimDays: 90, reminderHours: 48, nudgeDays: 75 };
export const afterDays = (from: string | Date, days: number) => new Date(new Date(from).getTime() + days * DAY);

export function memoryStore(): CallStore {
  const calls = new Map<string, Call>();
  const find = (hash: string) => (hash ? [...calls.values()].find((c) => c.tokenHash === hash) : undefined);
  const open = (c: Call, now: Date) => Date.parse(c.expiresAt) > now.getTime();
  return {
    save: async (call) => void calls.set(call.id, call),
    byId: async (id) => calls.get(id) ?? null,
    byTokenHash: async (hash) => find(hash) ?? null,
    markSent: async (id, paid) => {
      const call = calls.get(id);
      if (call?.status !== "pending") return false;
      calls.set(id, { ...call, ...paid, status: "sent" });
      return true;
    },
    claim: async (hash, claim, now) => {
      const call = find(hash);
      if (call?.status !== "sent" || !open(call, now)) return false;
      calls.set(call.id, { ...call, status: "claimed", claim });
      return true;
    },
    expire: async (id, now) => {
      const call = calls.get(id);
      if (call?.status !== "sent" || open(call, now)) return false;
      calls.set(id, { ...call, status: "expired" });
      return true;
    },
    update: async (id, progress) => {
      const call = calls.get(id);
      if (call) calls.set(id, { ...call, ...progress });
    },
    due: async () =>
      [...calls.values()].filter((c) => c.status === "sent" || (c.status === "expired" && !c.credit?.emailed) || (c.status === "claimed" && c.claim && !c.claim.notified)),
  };
}

export const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;
// An unreadable date counts as expired, so a bad row never stays open forever.
export const isExpired = (call: Call, now = new Date()) => call.status === "expired" || !(Date.parse(call.expiresAt) > now.getTime());

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

const secret = () => process.env.CALL_LINK_SECRET || null;
const sign = (key: string, what: string) => createHmac("sha256", key).update(what).digest();

// The link token is rebuilt from the Call id and CALL_LINK_SECRET whenever it is needed (the text, the 48 hour
// reminder), so only its hash is stored and a leaked row still cannot open a gift. Null without the secret.
export function linkFor(id: string): { token: string; tokenHash: string } | null {
  const key = secret();
  if (!key) return null;
  const token = sign(key, `call:${id}`).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

// The store credit code is rebuilt the same way: never stored, and a retry after a failed email sends the same code.
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function creditCode(id: string): string | null {
  const key = secret();
  if (!key) return null;
  return [...sign(key, `credit:${id}`).subarray(0, 16)].map((b) => CODE_LETTERS[b % CODE_LETTERS.length]).join("");
}

export const claimUrl = (token: string) => `${SITE_URL}/call/${token}`;

// US numbers only, as Shopify ships only within the US: returns +1 and 10 digits, or null.
export function usPhone(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 30 || /[^\d\s().+-]/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(ten) ? `+1${ten}` : null;
}
