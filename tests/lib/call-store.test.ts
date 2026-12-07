import { getCallStore } from "@/lib/call-store";

afterEach(() => vi.unstubAllEnvs());

describe("getCallStore", () => {
  it("is closed without DATABASE_URL", () => {
    vi.stubEnv("DATABASE_URL", "");
    expect(getCallStore()).toBeNull();
  });

  it("returns a store when DATABASE_URL is set", () => {
    vi.stubEnv("DATABASE_URL", "postgresql://user:pass@example-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require");
    expect(getCallStore()).toMatchObject({ save: expect.any(Function), claim: expect.any(Function) });
  });
});
