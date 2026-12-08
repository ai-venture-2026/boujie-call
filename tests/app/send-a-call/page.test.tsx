import { render, screen, within } from "@testing-library/react";
import SendACall from "@/app/send-a-call/page";
import Home from "@/app/page";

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

  it("opens the gift pop-up from the hero", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByRole("button", { name: "Send a Call" })).toHaveAttribute("aria-haspopup", "dialog");
  });

  it("marks the page Coming soon while it is closed", () => {
    render(<SendACall />);
    const hero = screen.getByRole("heading", { level: 1 }).closest("section") as HTMLElement;
    expect(within(hero).getByText("Send a Call, Coming soon")).toBeInTheDocument();
  });

  it("drops Coming soon once it opens", () => {
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true");
    render(<SendACall />);
    vi.unstubAllEnvs();
    expect(screen.queryByText(/Coming soon/)).toBeNull();
  });

  it("never offers the waitlist", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).not.toMatch(/waitlist/i);
  });


  it("lists the four steps in order", () => {
    render(<SendACall />);
    const steps = within(screen.getByRole("list", { name: "How a Call works" })).getAllByRole("heading");
    expect(steps.map((s) => s.textContent)).toEqual(["You choose their tier", "You write your message", "They get the Call", "They pick up"]);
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

  it("says the note is tucked inside the box", () => {
    render(<SendACall />);
    expect(screen.getByText("A personal note, tucked inside their box.")).toBeInTheDocument();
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
    expect(container.textContent).not.toMatch(/purchase|\bitems?\b|\bcart\b|\border\b|!/i);
  });

  it("describes the Call as an email", () => {
    const { container } = render(<SendACall />);
    expect(container.textContent).toMatch(/get an email/);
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

  it("lays the four steps in one column on phones", () => {
    render(<SendACall />);
    expect(screen.getByRole("list", { name: "How a Call works" })).toHaveClass("grid-cols-1");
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
    expect(within(close(container)).getByRole("button", { name: "Send a Call" })).toHaveAttribute("aria-haspopup", "dialog");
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
