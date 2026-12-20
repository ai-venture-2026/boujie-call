import { render, screen, within } from "@testing-library/react";
import SendACall from "@/app/gifts/page";
import Home from "@/app/page";

// Words shoppers see: structured data scripts are for search engines and use schema.org terms.
const visibleText = (c: Element) => {
  const copy = c.cloneNode(true) as Element;
  copy.querySelectorAll("script").forEach((s) => s.remove());
  return copy.textContent ?? "";
};

describe("Send a Call page", () => {
  it("titles the page Place your Boujie Call.", () => {
    render(<SendACall />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Place your Boujie Call.");
  });

  it("describes the hero wall as soft pink", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByRole("img")).toHaveAccessibleName(/soft pink wall/);
  });

  it("shows the rose slip photo in the hero", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByRole("img").getAttribute("src")).toContain("hero-rose-slip");
  });

  it("opens the gift pop-up from the hero, with a neutral label while Calls are closed", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByText("Gift boxes")).toBeInTheDocument();
    expect(within(hero).getByRole("button", { name: "Send a gift" })).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("names the hero button Send a Call once Calls open", () => {
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true");
    render(<SendACall />);
    vi.unstubAllEnvs();
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByRole("button", { name: "Send a Call" })).toBeInTheDocument();
  });

  it("marks only Send a Call Coming soon while it is closed", () => {
    const { container } = render(<SendACall />);
    const call = container.querySelector('[data-way="call"]') as HTMLElement;
    const box = container.querySelector('[data-way="box"]') as HTMLElement;
    expect(within(call).getByText("Coming soon")).toBeInTheDocument();
    expect(within(call).getByRole("button", { name: "Opens soon" })).toBeDisabled();
    expect(within(box).queryByText("Coming soon")).toBeNull();
    expect(within(box).getByRole("button", { name: "Send a Box" })).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("drops Coming soon once it opens", () => {
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true");
    const { container } = render(<SendACall />);
    vi.unstubAllEnvs();
    expect(screen.queryByText(/Coming soon/)).toBeNull();
    expect(within(container.querySelector('[data-way="call"]') as HTMLElement).getByRole("button", { name: "Send a Call" })).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("never offers the waitlist", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).not.toMatch(/waitlist/i);
  });


  it("sets Send a Box and Send a Call side by side, each with its own steps", () => {
    render(<SendACall />);
    const titles = (name: string) => within(screen.getByRole("list", { name })).getAllByRole("listitem").map((li) => li.querySelector("span > span")?.textContent);
    expect(titles("How Send a Box works")).toEqual(["Choose the box", "Choose for them", "Add their address", "We ship to them"]);
    expect(titles("How Send a Call works")).toEqual(["Choose the box", "They get a private link", "They choose", "We ship to them"]);
  });

  it("says who chooses in each way: the sender picks a Call's pieces, the receiver the colour, size and address", () => {
    render(<SendACall />);
    expect(screen.getByText("You choose everything.")).toBeInTheDocument();
    expect(screen.getByText("They choose their color and size.")).toBeInTheDocument();
    expect(screen.getByText("Pick the box and the pieces inside, and write your note.")).toBeInTheDocument();
    expect(screen.getByText("Their own color, size and address.")).toBeInTheDocument();
  });

  it("lists the seven things across the boxes, each with the boxes that hold it", () => {
    render(<SendACall />);
    const rows = within(screen.getByRole("list", { name: "Inside a Boujie Call" })).getAllByRole("listitem");
    expect(rows.map((r) => r.firstElementChild?.textContent)).toEqual(["The pieces", "Eye mask", "Scrunchie", "Slippers", "Satin robe", "Candle", "Blush box"]);
    expect(rows[3]).toHaveTextContent("In the Signature Call and the Boujie Experience.");
  });

  it("drops the old box contents", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).not.toMatch(/sleep set|forever rose|body mist|call card|luxury box/i);
  });

  it("shows the owner's three box prices and contents", () => {
    render(<SendACall />);
    const main = within(screen.getByRole("main"));
    expect(["$75.00", "$150.00", "$250.00"].map((p) => main.queryByText(p) !== null)).toEqual([true, true, true]);
    expect(main.queryByText("$40.00")).toBeNull();
    expect(main.queryByText("$55.00")).toBeNull();
    expect(main.getByText("Three pieces, a satin robe, slippers, an eye mask, a scrunchie and a candle.")).toBeInTheDocument();
  });

  it("says unclaimed Calls come back as store credit that never expires after 90 days", () => {
    render(<SendACall />);
    expect(screen.getByText(/90 days to claim.*store credit that never expires/)).toBeInTheDocument();
  });

  it("drops Price to come", () => {
    render(<SendACall />);
    expect(screen.queryByText("Price to come")).toBeNull();
  });

  it("tags no Call as most popular", () => {
    render(<SendACall />);
    expect(screen.queryByText("Most popular")).toBeNull();
  });

  it("says standard shipping is included", () => {
    render(<SendACall />);
    expect(screen.getByText("Standard shipping included.")).toBeInTheDocument();
    expect(screen.queryByText("Contents confirmed at launch.")).toBeNull();
  });

  it("shows each box open, with its own photo", () => {
    render(<SendACall />);
    const boxes = screen.getAllByRole("article");
    expect(boxes.map((b) => within(b).getByRole("img").getAttribute("src"))).toEqual([
      expect.stringContaining("mini-call"),
      expect.stringContaining("signature-call"),
      expect.stringContaining("boujie-experience"),
    ]);
    expect(within(boxes[2]).getByRole("img")).toHaveAccessibleName(/robe.*candle/);
  });

  it("gives each box a button that opens the gift pop-up", () => {
    render(<SendACall />);
    const buttons = screen.getAllByRole("article").map((b) => within(b).getByRole("button"));
    expect(buttons.map((b) => b.firstChild?.textContent)).toEqual(["Choose this box", "Choose this box", "Choose this box"]);
    expect(buttons.map((b) => b.textContent)).toEqual(["Choose this box, The Mini Call", "Choose this box, The Signature Call", "Choose this box, The Boujie Experience"]);
    expect(buttons.every((b) => b.getAttribute("aria-haspopup") === "dialog")).toBe(true);
  });

  it("keeps the ruled out words off Send a Call", () => {
    const { container } = render(<SendACall />);
    expect(visibleText(container)).not.toMatch(/purchase|\bitems?\b|\bcart\b|\border\b|!/i);
  });

  it("names no channel for the Call link until texts are approved", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).toMatch(/private link/);
    expect(container.textContent).not.toMatch(/\bemail\b|\btext\b/i);
  });
});

describe("Send a Call on phones", () => {
  it("sets the hero words over the photo", () => {
    render(<SendACall />);
    expect(screen.getByRole("heading", { level: 1 }).parentElement).toHaveClass("max-md:absolute", "max-md:bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-ribbon)_90%,transparent),color-mix(in_srgb,var(--color-ribbon)_75%,transparent)_calc(100%-10rem),transparent)]");
  });

  it("makes room for the holiday bar in the first screen", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section")!;
    expect(hero).toHaveClass("md:h-[calc(100svh_-_7rem_-_var(--holiday-bar,0px))]");
    expect(hero.firstElementChild).toHaveClass("h-[calc(100svh_-_6.75rem_-_var(--holiday-bar,0px))]");
  });

  it("stacks the two ways in one column on phones", () => {
    const { container } = render(<SendACall />);
    expect(container.querySelector('[data-way="box"]')?.parentElement).toHaveClass("grid-cols-1", "md:grid-cols-2");
  });
});

describe("Send a Call close", () => {
  const close = (c: HTMLElement) => c.querySelector("section#gift") as HTMLElement;

  it("sets the hero on ink", () => {
    render(<SendACall />);
    expect(screen.getByRole("heading", { level: 1 }).closest("section")).toHaveClass("bg-ribbon");
  });

  it("sets the box contents on blush", () => {
    render(<SendACall />);
    expect(screen.getByRole("heading", { name: "Inside a Boujie Call" }).parentElement).toHaveClass("bg-blush");
  });

  it("sets the closing section on ink", () => {
    const { container } = render(<SendACall />);
    expect(close(container)).toHaveClass("bg-ribbon");
  });

  it("closes on the mocha romper banner", () => {
    const { container } = render(<SendACall />);
    expect(within(close(container)).getByRole("img").getAttribute("src")).toContain("mocha-romper-banner");
  });

  it("ends on the gift button", () => {
    const { container } = render(<SendACall />);
    expect(within(close(container)).getByRole("button", { name: "Send a gift" })).toHaveAttribute("aria-haspopup", "dialog");
  });
});

describe("Call channel across pages", () => {
  it("drops the old email wording on Home", async () => {
    const { container } = render(await Home());
    expect(container.textContent).not.toMatch(/name and number/);
  });

  it("drops the old email wording on Send a Call", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).not.toMatch(/name and number/);
  });
});

describe("Gifts page address", () => {
  it("lives at /gifts under the gift boxes title", async () => {
    const { metadata } = await import("@/app/gifts/page");
    expect(metadata.title).toBe("Luxury Nightwear Gift Boxes | Boujie Call");
    expect(metadata.alternates?.canonical).toBe("/gifts");
  });

  it("sends the old /send-a-call address to /gifts for good", async () => {
    const config = (await import("../../../next.config")).default;
    expect(await config.redirects?.()).toEqual([{ source: "/send-a-call", destination: "/gifts", permanent: true }]);
  });

  it("keeps the owner's heading", () => {
    render(<SendACall />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Place your Boujie Call.");
  });
});

describe("Two ways spacing", () => {
  it("uses the standard section spacing, not the large one", () => {
    render(<SendACall />);
    const section = screen.getByRole("heading", { name: /Two ways to send/ }).closest("section");
    expect(section).toHaveClass("py-14", "md:py-section");
    expect(section).not.toHaveClass("md:py-section-lg");
  });
});
