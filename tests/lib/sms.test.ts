import { sendText } from "@/lib/sms";

const text = { to: "+14045550123", body: "Hello" };
let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubEnv("TWILIO_ACCOUNT_SID", "AC123");
  vi.stubEnv("TWILIO_AUTH_TOKEN", "secret");
  vi.stubEnv("TWILIO_FROM", "+14045550199");
  fetchMock = vi.fn().mockResolvedValue({ ok: true });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendText", () => {
  it("posts the message to Twilio with the account's login", async () => {
    expect(await sendText(text)).toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.twilio.com/2010-04-01/Accounts/AC123/Messages.json");
    expect(init.headers.Authorization).toBe(`Basic ${Buffer.from("AC123:secret").toString("base64")}`);
    expect(Object.fromEntries(init.body)).toEqual({ To: "+14045550123", Body: "Hello", From: "+14045550199" });
  });

  it("sends through a Messaging Service when given one", async () => {
    vi.stubEnv("TWILIO_FROM", "MG999");
    await sendText(text);
    expect(Object.fromEntries(fetchMock.mock.calls[0][1].body)).toMatchObject({ MessagingServiceSid: "MG999" });
  });

  it("sends nothing until all three settings exist", async () => {
    vi.stubEnv("TWILIO_AUTH_TOKEN", "");
    expect(await sendText(text)).toEqual({ ok: false, reason: "not configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports a refused or unreachable Twilio as failed", async () => {
    fetchMock.mockResolvedValueOnce({ ok: false }).mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect([await sendText(text), await sendText(text)]).toEqual([{ ok: false, reason: "failed" }, { ok: false, reason: "failed" }]);
  });
});
