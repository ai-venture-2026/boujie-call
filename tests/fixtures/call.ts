import type { Call } from "@/lib/calls";

// A paid, delivered one-piece Call that is still open; tests override what they need. The sender chose the
// piece; the receiver chooses its colour and size when claiming.
export const makeCall = (change: Partial<Call> = {}): Call => ({
  id: "6f1c2b9e-1d4a-4c6e-9a51-3b2f0d7e8c11",
  tier: "The Mini Call",
  pieces: [{ slug: "the-romper" }],
  senderName: "Mia",
  senderEmail: "mia@example.com",
  recipientName: "Ana",
  recipientEmail: "ana@example.com",
  recipientPhone: "+14045550123",
  note: "Happy birthday, love you",
  tokenHash: "h",
  status: "sent",
  createdAt: "2026-12-01T10:00:00.000Z",
  sentAt: "2026-12-01T10:05:00.000Z",
  expiresAt: "2099-01-01T00:00:00.000Z",
  deliveredAt: "2026-12-01T10:05:01.000Z",
  remindedAt: "",
  nudgedAt: "",
  orderId: "#1001",
  paidCents: 7500,
  ...change,
});

export const address = { name: "Ana Cruz", line1: "12 Main St", line2: "", city: "Atlanta", state: "GA", zip: "30303" };
