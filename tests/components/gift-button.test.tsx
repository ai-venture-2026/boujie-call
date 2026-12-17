import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { GiftButton } from "@/components/gift-button";
import * as sendModule from "@/lib/send-call";
import * as checkoutModule from "@/lib/checkout";

const open = () => fireEvent.click(screen.getByRole("button", { name: "Send a Call" }));
const dialog = () => screen.getByRole("dialog", { name: "Choose their gift" });
const type = (label: string, value: string) => fireEvent.change(within(dialog()).getByLabelText(label), { target: { value } });
const checked = (group: string) => within(dialog()).queryByRole("radiogroup", { name: group })?.querySelector("input:checked") ?? null;
const pick = (group: string, name?: string) => {
  const radios = within(within(dialog()).getByRole("radiogroup", { name: group })).getAllByRole("radio");
  fireEvent.click(name ? radios.find((r) => r.getAttribute("aria-label") === name)! : radios[0]);
};
// A shopper picks whatever is still missing (The Mini Call holds one piece), then presses Next. A Call's colour
// and size are the receiver's, so the sender picks only the piece.
const toDetails = () => {
  if (!checked("Choose a Call")) pick("Choose a Call", "The Mini Call");
  if (!checked("Piece 1: choose a piece")) pick("Piece 1: choose a piece", "The Romper");
  fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
};
const fill = () => {
  type("Your name", "Mia");
  type("Your email", "mia@example.com");
  type("Their first name", "Ana");
  type("Their mobile number", "(404) 555-0123");
  type("Their email", "ana@example.com");
  type("Your note", "Happy birthday");
};
const checkout = () => fireEvent.click(within(dialog()).getByRole("button", { name: "Continue to checkout" }));

beforeEach(() => vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true"));
afterEach(() => vi.unstubAllEnvs());
beforeEach(() => vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ "the-slip-dress": 4800, "the-romper": 4800 }) })));
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Gift pop-up", () => {
  it("counts the steps once Send a Call is open", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    expect(within(dialog()).getByText("Step 1 of 2")).toBeInTheDocument();
  });

  it("opens on the gift choice", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    expect(within(dialog()).getByRole("radiogroup", { name: "Choose a Call" })).toBeInTheDocument();
  });

  it("prices the three Calls from the owner's boxes", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    const prices = ["$75.00", "$150.00", "$250.00"].map((p) => within(dialog()).queryByText(p) !== null);
    expect(prices).toEqual([true, true, true]);
  });

  it("starts on the box its button names", () => {
    render(<GiftButton label="Send a Call" box="The Boujie Experience" />);
    open();
    expect(checked("Choose a Call")).toHaveAttribute("aria-label", "The Boujie Experience");
  });

  it("offers only pieces Shopify prices", async () => {
    render(<GiftButton label="Send a Call" />);
    open();
    await waitFor(() => expect(within(dialog()).queryByRole("radio", { name: "The Boujie Set" })).toBeNull());
  });

  it("starts on the piece it was given", () => {
    render(<GiftButton label="Send a Call" start={{ slug: "the-romper", colorway: "Mocha" }} />);
    open();
    expect(checked("Piece 1: choose a piece")).toHaveAttribute("aria-label", "The Romper");
  });

  it("keeps the colour it was given for a Box", () => {
    render(<GiftButton label="Send a Call" start={{ slug: "the-romper", colorway: "Mocha" }} />);
    open();
    pick("How should it arrive?", "Send a Box");
    expect(within(dialog()).getByRole("radio", { name: "Mocha" })).toBeChecked();
  });

  it("moves to their details on Next", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    expect(within(dialog()).getByLabelText("Their mobile number")).toBeInTheDocument();
  });

  it("says beside their number that texts are coming soon and the link is emailed for now", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    expect(within(dialog()).getByLabelText("Their mobile number")).toHaveAccessibleDescription("Texts are coming soon. For now we email them the link, so check their email below.");
  });

  it("shows the texts note when the info button is pressed, and hides it again", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    const info = within(dialog()).getByRole("button", { name: "About text messages" });
    expect(within(dialog()).queryByRole("tooltip")).toBeNull();
    fireEvent.click(info);
    expect(within(dialog()).getByRole("tooltip")).toHaveTextContent("Texts are coming soon.");
    expect(info).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(info);
    expect(within(dialog()).queryByRole("tooltip")).toBeNull();
  });

  it("says before payment that an unclaimed Call becomes store credit, not a refund", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    expect(within(dialog()).getByText(/within 90 days, the full amount comes back to you as store credit that never expires\. Calls are not refunded\./)).toBeInTheDocument();
  });

  it("keeps the choice when going back", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    toDetails();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Back" }));
    expect(checked("Piece 1: choose a piece")).toHaveAttribute("aria-label", "The Romper");
  });

  it("sends every piece with the details, then opens checkout", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const start = vi.spyOn(sendModule, "startCall").mockResolvedValue({ ok: true, url: "https://shop.example/checkouts/call" });
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Signature Call");
    pick("Piece 1: choose a piece", "The Romper");
    pick("Piece 2: choose a piece", "The Slip Dress");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    fill();
    checkout();
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://shop.example/checkouts/call"));
    expect(start).toHaveBeenCalledWith({
      tier: "The Signature Call",
      pieces: [{ slug: "the-romper" }, { slug: "the-slip-dress" }],
      senderName: "Mia",
      senderEmail: "mia@example.com",
      recipientName: "Ana",
      recipientPhone: "(404) 555-0123",
      recipientEmail: "ana@example.com",
      note: "Happy birthday",
    });
  });

  it("asks for no colours or sizes in Send a Call, since the receiver chooses them", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(dialog()).queryByRole("radiogroup", { name: "Piece 1: choose a colour" })).toBeNull();
    expect(within(dialog()).queryByRole("radiogroup", { name: "Piece 1: choose a size" })).toBeNull();
  });

  it("asks for one piece per slot in the Call", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Boujie Experience");
    expect(within(dialog()).getAllByRole("radiogroup", { name: /^Piece \d: choose a piece$/ })).toHaveLength(3);
  });

  it("says Opening checkout and blocks a second press", () => {
    vi.spyOn(sendModule, "startCall").mockReturnValue(new Promise(() => {}));
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    fill();
    checkout();
    expect(within(dialog()).getByRole("button", { name: "Opening checkout…" })).toBeDisabled();
  });

  it("shows the answer inside the pop-up", async () => {
    vi.spyOn(sendModule, "startCall").mockResolvedValue({ ok: false, message: "Send a Call opens soon." });
    render(<GiftButton label="Send a Call" />);
    open();
    toDetails();
    fill();
    checkout();
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("Send a Call opens soon.");
  });

  it("closes without sending", () => {
    const start = vi.spyOn(sendModule, "startCall");
    render(<GiftButton label="Send a Call" />);
    open();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    expect(document.querySelector("dialog")).not.toHaveAttribute("open");
    expect(start).not.toHaveBeenCalled();
  });

  it("names each pop-up's choices apart when a page has two", () => {
    render(
      <>
        <GiftButton label="Send a Call" />
        <GiftButton label="Gift it" />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send a Call" }));
    fireEvent.click(screen.getByRole("button", { name: "Gift it" }));
    const names = [...document.querySelectorAll<HTMLInputElement>('input[aria-label="The Signature Call"]')].map((r) => r.name);
    expect(new Set(names).size).toBe(2);
  });
});

describe("Gift pop-up starts with nothing chosen", () => {
  it("opens a general Send a Call with no Call or piece chosen", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    expect([checked("Choose a Call"), checked("Piece 1: choose a piece")]).toEqual([null, null]);
  });

  it("keeps Next greyed out while a choice is missing", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Signature Call");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  });

  it("explains what is still missing beside Next", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAccessibleDescription("Choose a Call, then a piece for each.");
  });

  it("enables Next once the Call and its pieces are chosen", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "false");
  });

  it("hides a Box's colour row until a piece is chosen", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("How should it arrive?", "Send a Box");
    expect(within(dialog()).queryByRole("radiogroup", { name: "Piece 1: choose a colour" })).toBeNull();
  });

  it("shows a Box piece's colours once it is chosen", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("How should it arrive?", "Send a Box");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(within(dialog()).getByRole("radiogroup", { name: "Piece 1: choose a colour" })).getAllByRole("radio").length).toBeGreaterThan(0);
  });

  it("keeps Next reachable by keyboard while a choice is missing", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    expect(within(dialog()).getByRole("button", { name: "Next" })).not.toBeDisabled();
  });

  it("stays on step 1 when Next is pressed with a choice missing", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    expect(within(dialog()).getByText("Step 1 of 2")).toBeInTheDocument();
  });

  it("drops the hint from Next once everything is chosen", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(dialog()).getByRole("button", { name: "Next" })).not.toHaveAttribute("aria-describedby");
  });

  it("keeps Next unavailable for a piece that is not for sale", async () => {
    render(<GiftButton label="Send as a gift" start={{ slug: "the-boujie-set", colorway: "Rose" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Send as a gift" }));
    await waitFor(() => expect(within(dialog()).queryByRole("radio", { name: "The Boujie Set" })).toBeNull());
    pick("Choose a Call", "The Mini Call");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  });

  it("keeps a Box's Next unavailable for a colour the piece does not come in", () => {
    render(<GiftButton label="Send as a gift" start={{ slug: "the-romper", colorway: "Bloom" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Send as a gift" }));
    pick("How should it arrive?", "Send a Box");
    pick("Choose a box", "The Mini Call");
    pick("Piece 1: choose a size", "M");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
  });

  it("clears a Box's colour when another piece is chosen", () => {
    render(<GiftButton label="Send a Call" start={{ slug: "the-romper", colorway: "Mocha" }} />);
    open();
    pick("How should it arrive?", "Send a Box");
    pick("Piece 1: choose a piece", "The Slip Dress");
    expect(checked("Piece 1: choose a colour")).toBeNull();
  });

  it("keeps the product page's choice in Send as a gift", () => {
    render(<GiftButton label="Send as a gift" start={{ slug: "the-romper", colorway: "Mocha" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Send as a gift" }));
    expect([checked("Choose a Call"), checked("Piece 1: choose a piece")?.getAttribute("aria-label")]).toEqual([null, "The Romper"]);
    pick("How should it arrive?", "Send a Box");
    expect(checked("Piece 1: choose a colour")).toHaveAttribute("aria-label", "Mocha");
  });
});

describe("Gift pop-up before Send a Call opens", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", ""));

  it("keeps Send a Call out of reach", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    fireEvent.click(within(dialog()).getByRole("radio", { name: "Send a Call" }));
    expect(within(dialog()).getByRole("radiogroup", { name: "Choose a box" })).toBeInTheDocument();
  });

  it("never sends a Call while closed", async () => {
    const start = vi.spyOn(sendModule, "startCall");
    vi.spyOn(checkoutModule, "startBoxCheckout").mockResolvedValue({ ok: false, message: "Checkout opens soon." });
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a box", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    pick("Piece 1: choose a colour", "Mocha");
    pick("Piece 1: choose a size", "M");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    type("Your name", "Mia");
    type("Their first name", "Ana");
    type("Your note", "Hi");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Continue to checkout" }));
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("Checkout opens soon.");
    expect(start).not.toHaveBeenCalled();
  });
});

describe("Send a Box in the gift pop-up", () => {
  const asBox = () => pick("How should it arrive?", "Send a Box");
  const slotGroups = (what: string) => within(dialog()).queryAllByRole("radiogroup", { name: new RegExp(`^Piece \\d: choose a ${what}$`) });
  const fillSlot = (n: number) => {
    pick(`Piece ${n}: choose a piece`, "The Romper");
    pick(`Piece ${n}: choose a colour`, "Mocha");
    pick(`Piece ${n}: choose a size`, "M");
  };

  it("asks how the gift should arrive", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    const ways = within(within(dialog()).getByRole("radiogroup", { name: "How should it arrive?" })).getAllByRole("radio");
    expect(ways.map((r) => r.getAttribute("aria-label"))).toEqual(["Send a Box", "Send a Call"]);
  });

  it("offers only Send a Box while Calls are closed", () => {
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "");
    render(<GiftButton label="Send a Call" />);
    open();
    expect(within(dialog()).getByRole("radio", { name: "Send a Box" })).toBeChecked();
    expect(within(dialog()).getByRole("radio", { name: "Send a Call" })).toBeDisabled();
    expect(within(dialog()).getByText("Coming soon")).toBeInTheDocument();
  });

  it("shows the chosen box's photo, and changes it with the box", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    expect(within(dialog()).queryByRole("img")).toBeNull();
    pick("Choose a box", "The Signature Call");
    pick("Piece 1: choose a piece", "The Romper");
    pick("Piece 1: choose a colour", "Mocha");
    expect(within(dialog()).getByRole("img")).toHaveAccessibleName(/rose piece and a black piece, slippers/);
    pick("Choose a box", "The Mini Call");
    expect(within(dialog()).getByRole("img").getAttribute("src")).toContain("mini-call");
  });

  it("shows the box's photo in a Call, as the colour is still the receiver's to choose", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Boujie Experience");
    expect(within(dialog()).getByRole("img").getAttribute("src")).toContain("boujie-experience");
    pick("Piece 1: choose a piece", "The Romper");
    expect(within(dialog()).getByRole("img").getAttribute("src")).toContain("boujie-experience");
  });

  it("asks for one piece slot per piece in the box", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    pick("Choose a box", "The Boujie Experience");
    expect(slotGroups("piece")).toHaveLength(3);
    pick("Choose a box", "The Mini Call");
    expect(slotGroups("piece")).toHaveLength(1);
  });

  it("keeps Next unavailable until every piece is complete", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    pick("Choose a box", "The Signature Call");
    fillSlot(1);
    pick("Piece 2: choose a piece", "The Romper");
    pick("Piece 2: choose a colour", "Mocha");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    pick("Piece 2: choose a size", "S");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAccessibleDescription("Choose a box, then a piece, colour and size for each. Also choose a slipper size.");
    pick("Choose a slipper size", "M (7 to 9)");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "false");
  });

  it("leaves email out of the Send a Box details step", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    pick("Choose a box", "The Mini Call");
    fillSlot(1);
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    expect(within(dialog()).getByLabelText("Their first name")).toBeInTheDocument();
    expect(within(dialog()).queryByLabelText("Their email")).toBeNull();
    expect(within(dialog()).getByText("You'll enter their address at checkout.")).toBeInTheDocument();
  });

  it("goes to Shopify checkout with the chosen box", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const startBox = vi.spyOn(checkoutModule, "startBoxCheckout").mockResolvedValue({ ok: true, url: "https://shop.example/checkouts/box" });
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    pick("Choose a box", "The Mini Call");
    fillSlot(1);
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    type("Your name", "Mia");
    type("Their first name", "Ana");
    type("Your note", "Happy holidays");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Continue to checkout" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://shop.example/checkouts/box"));
    expect(startBox).toHaveBeenCalledWith({ tier: "The Mini Call", pieces: [{ slug: "the-romper", colorway: "Mocha", size: "M" }], extras: {}, senderName: "Mia", recipientName: "Ana", note: "Happy holidays" });
  });

  it("sends the robe and slipper sizes of The Boujie Experience", async () => {
    const startBox = vi.spyOn(checkoutModule, "startBoxCheckout").mockResolvedValue({ ok: false, message: "Stop here." });
    render(<GiftButton label="Send a Call" />);
    open();
    asBox();
    pick("Choose a box", "The Boujie Experience");
    [1, 2, 3].forEach(fillSlot);
    pick("Choose a robe size", "S/M");
    pick("Choose a slipper size", "L (9 to 11)");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Next" }));
    expect(within(dialog()).getByText(/; Robe, S\/M; Slippers, L \(9 to 11\)$/)).toBeInTheDocument();
    type("Your name", "Mia");
    type("Their first name", "Ana");
    type("Your note", "Hi");
    fireEvent.click(within(dialog()).getByRole("button", { name: "Continue to checkout" }));
    await within(dialog()).findByRole("alert");
    expect(startBox).toHaveBeenCalledWith(expect.objectContaining({ extras: { Robe: "S/M", Slippers: "L (9 to 11)" } }));
  });

  it("asks for a robe or slipper size only in boxes that hold one, and never in a Call", () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("Choose a Call", "The Boujie Experience");
    const asked = () => within(dialog()).queryAllByRole("radiogroup", { name: /^Choose a (robe|slipper) size$/ }).length;
    expect(asked()).toBe(0);
    asBox();
    expect(asked()).toBe(2);
    pick("Choose a box", "The Signature Call");
    expect(asked()).toBe(1);
    pick("Choose a box", "The Mini Call");
    expect(asked()).toBe(0);
  });
});

describe("Sold-out sizes in Send a Box", () => {
  const prices = { "the-slip-dress": 4800, "the-romper": 4800 };
  const answer = (body: unknown) => Promise.resolve({ ok: true, json: async () => body });
  const stubStock = (stock: () => Promise<unknown>) =>
    vi.stubGlobal("fetch", vi.fn((url: string) => (url === "/api/stock" ? stock() : answer(prices))));
  const mochaRomper = () => {
    render(<GiftButton label="Send a Call" />);
    open();
    pick("How should it arrive?", "Send a Box");
    pick("Choose a box", "The Mini Call");
    pick("Piece 1: choose a piece", "The Romper");
    pick("Piece 1: choose a colour", "Mocha");
  };
  const sizes = () => within(within(dialog()).getByRole("radiogroup", { name: "Piece 1: choose a size" }));

  it("keeps a sold-out size out of reach", async () => {
    stubStock(() => answer({ "the-romper": ["Mocha/M"] }));
    mochaRomper();
    expect(await sizes().findByRole("radio", { name: "M, sold out" })).toBeDisabled();
  });

  it("keeps a size in stock choosable", async () => {
    stubStock(() => answer({ "the-romper": ["Mocha/M"] }));
    mochaRomper();
    await sizes().findByRole("radio", { name: "M, sold out" });
    expect(sizes().getByRole("radio", { name: "S" })).toBeEnabled();
  });

  it("keeps every size choosable when stock cannot be read", async () => {
    stubStock(() => Promise.reject(new Error("offline")));
    mochaRomper();
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/stock"));
    expect(sizes().getByRole("radio", { name: "M" })).toBeEnabled();
  });

  it("keeps Next unavailable when a chosen size turns out sold out", async () => {
    let release: (body: unknown) => void = () => {};
    stubStock(() => new Promise((resolve) => (release = (body) => resolve({ ok: true, json: async () => body }))));
    mochaRomper();
    pick("Piece 1: choose a size", "M");
    expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "false");
    release({ "the-romper": ["Mocha/M"] });
    await waitFor(() => expect(within(dialog()).getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true"));
  });

  it("keeps the same size open in a colour where it is in stock", async () => {
    stubStock(() => answer({ "the-romper": ["Mocha/M"] }));
    mochaRomper();
    await sizes().findByRole("radio", { name: "M, sold out" });
    pick("Piece 1: choose a colour", "Rose");
    expect(sizes().getByRole("radio", { name: "M" })).toBeEnabled();
  });

  it("says why a size was cleared when the new colour has none left", async () => {
    stubStock(() => answer({ "the-romper": ["Mocha/M"] }));
    mochaRomper();
    pick("Piece 1: choose a colour", "Rose");
    await sizes().findByRole("radio", { name: "M" });
    pick("Piece 1: choose a size", "M");
    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/stock"));
    pick("Piece 1: choose a colour", "Mocha");
    expect(within(dialog()).getByRole("status")).toHaveTextContent("M is sold out in Mocha. Choose another size.");
  });

  it("says why a chosen size was cleared when stock arrives", async () => {
    let release: (body: unknown) => void = () => {};
    stubStock(() => new Promise((resolve) => (release = (body) => resolve({ ok: true, json: async () => body }))));
    mochaRomper();
    pick("Piece 1: choose a size", "M");
    release({ "the-romper": ["Mocha/M"] });
    await waitFor(() => expect(within(dialog()).getByRole("status")).toHaveTextContent("M is sold out in Mocha. Choose another size."));
  });

  it("reads stock again each time the pop-up opens", async () => {
    stubStock(() => answer({}));
    mochaRomper();
    fireEvent.click(within(dialog()).getByRole("button", { name: "Close" }));
    open();
    await waitFor(() => expect(vi.mocked(fetch).mock.calls.filter(([url]) => url === "/api/stock")).toHaveLength(2));
  });
});

describe("Gift pop-up tells the two ways apart", () => {
  it("says who chooses in each way, with no channel named", async () => {
    const { GiftButton } = await import("@/components/gift-button");
    const { render, screen, fireEvent } = await import("@testing-library/react");
    render(<GiftButton label="Send a gift" />);
    fireEvent.click(screen.getByRole("button", { name: "Send a gift" }));
    expect(screen.getByText("You choose their pieces, sizes and colours, and enter their address. We ship straight to them.")).toBeInTheDocument();
    expect(screen.getByText("You choose their pieces. They choose their colours, sizes and address from a private link.")).toBeInTheDocument();
  });

  it("opens a Send a Box button on Send a Box even once Calls open", async () => {
    vi.stubEnv("NEXT_PUBLIC_CALLS_OPEN", "true");
    const { GiftButton } = await import("@/components/gift-button");
    const { render, screen, fireEvent } = await import("@testing-library/react");
    render(<GiftButton label="Send a Box" way="box" />);
    fireEvent.click(screen.getByRole("button", { name: "Send a Box" }));
    vi.unstubAllEnvs();
    expect(screen.getByRole("radio", { name: "Send a Box" })).toBeChecked();
  });
});
