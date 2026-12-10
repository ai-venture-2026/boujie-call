import { callEmail, creditEmail, linkExpiry, linkText, nudgeEmail, reminderEmail, sendLink } from "@/lib/call-messages";
import { SITE_URL } from "@/lib/content";
import { makeCall } from "../fixtures/call";

const url = `${SITE_URL}/call/abc`;
const call = makeCall({ expiresAt: "2027-03-01T15:00:00.000Z" });

describe("the link text", () => {
  it("names the sender and carries the link and opt-out", () => {
    expect(linkText(call, url)).toBe(`Mia sent you a Boujie Call. Choose your colour, size and where to send it: ${url} Reply STOP to opt out.`);
  });
});

describe("gift email", () => {
  it("names the sender in the subject", () => {
    expect(callEmail(call, url).subject).toBe("Mia sent you a Boujie Call");
  });

  it("puts the note above a claim button", () => {
    const { html, text } = callEmail(call, url);
    expect(html).toContain("Happy birthday, love you");
    expect(html).toContain(`href="${url}"`);
    expect(text).toContain(url);
  });

  it("shows HTML in a note or name as text", () => {
    const { html } = callEmail({ ...call, note: '<img src=x onerror="alert(1)">', senderName: "<b>Mia</b>" }, url);
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>Mia</b>");
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
  });
});

describe("the 48 hour reminder", () => {
  it("carries the link and the last day to claim", () => {
    const { subject, text } = reminderEmail(call, url);
    expect(subject).toBe("Your Call from Mia is waiting");
    expect(text).toContain(url);
    expect(text).toContain("March 1, 2027");
  });
});

describe("the day 75 sender email", () => {
  it("says the gift is waiting, until when, and how to resend or redirect it", () => {
    const { subject, text } = nudgeEmail(call);
    expect(subject).toBe("Ana hasn't claimed your Call yet");
    expect(text).toContain("March 1, 2027");
    expect(text).toMatch(/resend it, or send it to someone else/);
    expect(text).toMatch(/store credit that never expires/);
  });
});

describe("the store credit email", () => {
  it("gives the amount and the code, and says it never expires", () => {
    const { subject, text } = creditEmail(call, "ABCD2345EFGH6789");
    expect(subject).toBe("Your Call to Ana is now store credit");
    expect(text).toContain("$75.00");
    expect(text).toContain("ABCD2345EFGH6789");
    expect(text).toContain("never expires");
  });
});

describe("linkExpiry", () => {
  it("is 90 days after the link is sent", () => {
    expect(linkExpiry("2026-12-01T10:00:00.000Z")).toBe("2027-03-01T10:00:00.000Z");
  });
});

describe("sendLink", () => {
  const ok = { ok: true } as const;

  it("texts the link to the receiver's phone", async () => {
    const text = vi.fn().mockResolvedValue(ok);
    const email = vi.fn();
    expect(await sendLink(call, url, { text, email })).toEqual(ok);
    expect(text).toHaveBeenCalledWith({ to: "+14045550123", body: linkText(call, url) });
    expect(email).not.toHaveBeenCalled();
  });

  it("emails the link while texting is not set up", async () => {
    const text = vi.fn().mockResolvedValue({ ok: false, reason: "not configured" });
    const email = vi.fn().mockResolvedValue(ok);
    await sendLink(call, url, { text, email });
    expect(email).toHaveBeenCalledWith(expect.objectContaining({ to: "ana@example.com", subject: "Mia sent you a Boujie Call" }));
  });

  it("does not switch to email when a text fails, so the daily job retries the text", async () => {
    const email = vi.fn();
    expect(await sendLink(call, url, { text: vi.fn().mockResolvedValue({ ok: false, reason: "failed" }), email })).toEqual({ ok: false, reason: "failed" });
    expect(email).not.toHaveBeenCalled();
  });

  it("emails a Call saved without a phone", async () => {
    const text = vi.fn();
    const email = vi.fn().mockResolvedValue(ok);
    await sendLink({ ...call, recipientPhone: "" }, url, { text, email });
    expect(text).not.toHaveBeenCalled();
    expect(email).toHaveBeenCalled();
  });
});
