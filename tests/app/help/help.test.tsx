import { render, screen, within } from "@testing-library/react";
import HelpPage, { metadata as helpMetadata } from "@/app/help/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import ShippingPage from "@/app/shipping/page";
import RefundsPage from "@/app/refunds/page";
import sitemap from "@/app/sitemap";
import { SiteFooter } from "@/components/site-footer";
import * as helpModule from "@/lib/help";

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, usePathname: () => "/help" }));

const empty = helpModule.getHelp();
const nothingLive = { ...empty, contactEmail: null, privacy: null, terms: null, shipping: null, refunds: null };
const filled = {
  ...empty,
  contactEmail: "hello@boujiecall.com",
  topics: [
    { q: "How long does shipping take?", a: "Three to five business days." },
    { q: "What is your returns policy?", a: null },
  ],
  privacy: { updated: "1 December 2026", sections: [{ heading: "What we collect", body: ["Your name and email when you order."] }] },
  terms: null,
  shipping: null,
  refunds: null,
};
const use = (content: typeof empty) => vi.spyOn(helpModule, "getHelp").mockReturnValue(content);

afterEach(() => vi.restoreAllMocks());

describe("Help page", () => {
  it("does not exist without a contact email", () => {
    use(nothingLive);
    expect(() => HelpPage()).toThrow("NEXT_NOT_FOUND");
  });

  it("shows the contact email as a link", () => {
    use(filled);
    render(HelpPage());
    expect(screen.getByRole("link", { name: "hello@boujiecall.com" })).toHaveAttribute("href", "mailto:hello@boujiecall.com");
  });

  it("lists only the questions that have answers", () => {
    use(filled);
    render(HelpPage());
    expect(screen.getByText("How long does shipping take?")).toBeInTheDocument();
    expect(screen.queryByText("What is your returns policy?")).toBeNull();
  });
});

describe("Policy pages", () => {
  it.each([
    ["Privacy Policy", PrivacyPage],
    ["Terms of Service", TermsPage],
    ["Shipping Policy", ShippingPage],
    ["Refunds and Exchanges", RefundsPage],
  ])("keeps %s hidden until its text exists", (_, Page) => {
    use(nothingLive);
    expect(() => Page()).toThrow("NEXT_NOT_FOUND");
  });

  it("shows the Privacy Policy sections once written", () => {
    use(filled);
    render(PrivacyPage());
    expect(screen.getByRole("heading", { level: 2, name: "What we collect" })).toBeInTheDocument();
  });

  it("dates the Privacy Policy", () => {
    use(filled);
    render(PrivacyPage());
    expect(screen.getByText("Last updated 1 December 2026")).toBeInTheDocument();
  });
});

describe("Owner's help answers", () => {
  it("shows the owner's contact email as a link", () => {
    render(HelpPage());
    expect(screen.getByRole("link", { name: "Boujiecallsupport@gmail.com" })).toHaveAttribute("href", "mailto:Boujiecallsupport@gmail.com");
  });

  it("links to Help from the footer", () => {
    render(<SiteFooter />);
    expect(within(screen.getByRole("navigation", { name: "Help" })).getByRole("link", { name: "Help" })).toHaveAttribute("href", "/help");
  });

  it("explains what happens to a gift that is never claimed", () => {
    render(HelpPage());
    expect(screen.getByText(/full amount comes back to you as store credit that never expires/)).toHaveTextContent("90 days");
  });

  it("says unclaimed Calls are not refunded", () => {
    render(HelpPage());
    expect(screen.getByText(/full amount comes back to you as store credit/)).toHaveTextContent("Calls are not refunded.");
  });

  it("answers how to find your size", () => {
    render(HelpPage());
    expect(screen.getByText(/Every product page has a Size guide/)).toBeInTheDocument();
  });

  it("answers how long shipping takes", () => {
    render(HelpPage());
    expect(screen.getByText(/estimated delivery is 3 to 7 business days for standard shipping/)).toBeInTheDocument();
  });

  it("answers the returns policy", () => {
    render(HelpPage());
    expect(screen.getByText(/all orders are final/)).toBeInTheDocument();
  });

  it("describes only the answered topics to search engines", () => {
    expect(helpMetadata.description).toBe("Answers on shipping times and costs, final-sale returns, Send a Box and Send a Call, what happens to an unclaimed gift, and how to reach Boujie Call support.");
  });
});

describe("Footer Help column", () => {
  it("stays out of the footer while nothing is live", () => {
    use(nothingLive);
    render(<SiteFooter />);
    expect(screen.queryByRole("navigation", { name: "Help" })).toBeNull();
  });

  it("links only the live pages", () => {
    use(filled);
    render(<SiteFooter />);
    const links = within(screen.getByRole("navigation", { name: "Help" })).getAllByRole("link").map((l) => l.textContent);
    expect(links).toEqual(["Help", "Privacy Policy"]);
  });
});

describe("Sitemap help pages", () => {
  it("adds live help pages to the sitemap", () => {
    use(filled);
    expect(sitemap().map((e) => e.url)).toEqual(expect.arrayContaining(["https://boujiecall.com/help", "https://boujiecall.com/privacy"]));
  });

  it("leaves Terms out of the sitemap until written", () => {
    use(filled);
    expect(sitemap().map((e) => e.url)).not.toContain("https://boujiecall.com/terms");
  });
});

describe("The owner's policies", () => {
  it.each([
    ["Privacy Policy", PrivacyPage, "When we share it"],
    ["Terms of Service", TermsPage, "10. Governing law"],
    ["Shipping Policy", ShippingPage, "Holiday cutoffs"],
    ["Refunds and Exchanges", RefundsPage, "If the mistake is ours"],
  ])("shows the %s with its sections", (title, Page, heading) => {
    render(Page());
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: heading })).toBeInTheDocument();
  });

  it.each([PrivacyPage, TermsPage, ShippingPage, RefundsPage])("dates every policy Dec 17, 2026, when Calls became orders", (Page) => {
    render(Page());
    expect(screen.getByText("Last updated Dec 17, 2026")).toBeInTheDocument();
  });

  it.each([PrivacyPage, TermsPage, ShippingPage, RefundsPage])("calls a purchase an order, and keeps Call for the Send a Call gift", (Page) => {
    const { container } = render(Page());
    const text = container.querySelector("main")!.textContent!;
    expect(text).not.toMatch(/all Calls|process Calls|deliver Calls|Calls placed|Calls already placed|Call number|every Call|Our Calls|a paid Call|Call involved/);
    expect(text).not.toMatch(/we email her a link/);
  });

  it("keeps mobile numbers from marketing partners and says how to end texts", () => {
    render(PrivacyPage());
    expect(screen.getByText(/Mobile numbers are not shared with marketing partners\./)).toBeInTheDocument();
    expect(screen.getByText(/reply STOP to end texts\./)).toBeInTheDocument();
  });

  it("says the receiver chooses their color, size and address in the Shipping Policy", () => {
    render(ShippingPage());
    expect(screen.getByText(/Send a Call: you choose the pieces, and we send them a private link to choose their color, size and address/)).toBeInTheDocument();
  });

  it("gives the Privacy Policy a Text messages section", () => {
    render(PrivacyPage());
    expect(screen.getByRole("heading", { level: 2, name: "Text messages" })).toBeInTheDocument();
  });

  it("shows the approved privacy line for texts", () => {
    render(PrivacyPage());
    expect(screen.getByText("If you sign up for texts, we use your number only to send the messages you asked for. We do not sell or share your mobile number or text consent with third parties or affiliates for their marketing.")).toBeInTheDocument();
  });

  it("gives the Terms a 12. Text messages section", () => {
    render(TermsPage());
    expect(screen.getByRole("heading", { level: 2, name: "12. Text messages" })).toBeInTheDocument();
  });

  it("states the text-message terms carriers require", () => {
    render(TermsPage());
    expect(screen.getByText("By signing up, you agree to receive recurring marketing texts from Boujie Call at the number you gave. Consent is not a condition of purchase. Message frequency varies. Message and data rates may apply. Reply STOP to cancel or HELP for help.")).toBeInTheDocument();
  });

  it("moves Terms contact to section 13", () => {
    render(TermsPage());
    expect(screen.getByRole("heading", { level: 2, name: "13. Contact us" })).toBeInTheDocument();
  });

  it("prices standard shipping at $10", () => {
    render(ShippingPage());
    expect(screen.getByText("Standard: $10, estimated delivery 3 to 7 business days after processing.")).toBeInTheDocument();
  });

  it("prices expedited shipping at $18", () => {
    render(ShippingPage());
    expect(screen.getByText("Expedited: $18, estimated delivery 1 to 3 business days after processing.")).toBeInTheDocument();
  });

  it("ships standard free on $70 or more", () => {
    render(ShippingPage());
    expect(screen.getByText("Standard shipping is free on $70 or more and included with gift boxes.")).toBeInTheDocument();
  });

  it("links all five help pages from the footer", () => {
    render(<SiteFooter />);
    const links = within(screen.getByRole("navigation", { name: "Help" })).getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(links).toEqual(["/help", "/privacy", "/terms", "/shipping", "/refunds"]);
  });
});

describe("Help on the two ways to send a gift", () => {
  const answer = (q: string) => helpModule.getHelp().topics.find((t) => t.q === q)?.a ?? "";

  it("says Send a Box takes their address at checkout", () => {
    expect(answer("Do I need their address to send a gift?")).toMatch(/Send a Box, yes: you enter it at checkout/);
  });

  it("says Send a Call lets them enter their own address", () => {
    expect(answer("Do I need their address to send a gift?")).toMatch(/Send a Call, no: .* they choose their own color and size and enter their address/);
  });

  it("says the sender chooses a Call's pieces and the receiver the colour and size", () => {
    expect(answer("What is the difference between Send a Box and Send a Call?")).toMatch(/With Send a Call .*you choose their pieces, they get a private link to pick their own color, size and address/);
  });
});
