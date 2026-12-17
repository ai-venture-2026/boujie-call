import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import CallPage, { metadata } from "@/app/call/[token]/page";
import * as viewModule from "@/lib/call-view";
import * as claimModule from "@/lib/claim";
import { tiers } from "@/lib/content";

vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, usePathname: () => "/call/x" }));

const sizes = ["S", "M", "L", "XL"];
const romper = {
  piece: "The Romper",
  slug: "the-romper",
  sizes,
  colours: [
    { name: "Mocha", swatch: "#6b4a3a", photo: "/images/products/studio/the-romper-mocha-front.webp", soldOut: [] },
    { name: "Rose", swatch: "#f2a7c3", photo: "/images/products/studio/the-romper-rose-front.webp", soldOut: ["S"] },
  ],
};
const dress = { piece: "The Slip Dress", slug: "the-slip-dress", sizes, colours: [{ name: "After Dark", swatch: "#141014", photo: "", soldOut: [] }] };
const open = { state: "open" as const, senderName: "Mia", recipientName: "Ana", note: "Happy birthday", pieces: [romper], extras: [] };
const page = async () => render(await CallPage({ params: Promise.resolve({ token: "t" }) }));

const fill = () => {
  fireEvent.change(screen.getByLabelText("Street address"), { target: { value: "12 Main St" } });
  fireEvent.change(screen.getByLabelText("City"), { target: { value: "Atlanta" } });
  fireEvent.change(screen.getByLabelText("State"), { target: { value: "GA" } });
  fireEvent.change(screen.getByLabelText("ZIP code"), { target: { value: "30303" } });
};

afterEach(() => vi.restoreAllMocks());

describe("Claim page", () => {
  beforeEach(() => vi.spyOn(viewModule, "callView").mockResolvedValue(open));

  it("headlines who sent which piece, leaving the colour to the receiver", async () => {
    await page();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mia sent you The Romper");
    expect(screen.getByText("Choose your color and size, and where to send it.")).toBeInTheDocument();
  });

  it("offers every colour of the piece", async () => {
    await page();
    const colours = within(screen.getByRole("group", { name: /Your color/ })).getAllByRole("radio");
    expect(colours.map((r) => r.getAttribute("aria-label"))).toEqual(["Mocha", "Rose"]);
  });

  it("shows the photo of the colour they choose", async () => {
    await page();
    expect(screen.getByRole("img", { name: "The Romper" }).getAttribute("src")).toContain("mocha");
    fireEvent.click(screen.getByRole("radio", { name: "Rose" }));
    expect(screen.getByRole("img", { name: "The Romper in Rose" }).getAttribute("src")).toContain("rose");
  });

  it("shows the sender's note", async () => {
    await page();
    expect(screen.getByText("“Happy birthday”")).toBeInTheDocument();
  });

  it("shows no price", async () => {
    await page();
    expect(screen.getByRole("main").textContent).not.toContain("$");
  });

  it("disables a size sold out in the chosen colour only", async () => {
    await page();
    expect(screen.getByRole("radio", { name: "S" })).toBeEnabled();
    fireEvent.click(screen.getByRole("radio", { name: "Rose" }));
    expect(screen.getByRole("radio", { name: "S, sold out" })).toBeDisabled();
  });

  it("clears a size that is sold out in the newly chosen colour", async () => {
    await page();
    fireEvent.click(screen.getByRole("radio", { name: "Mocha" }));
    fireEvent.click(screen.getByRole("radio", { name: "S" }));
    fireEvent.click(screen.getByRole("radio", { name: "Rose" }));
    expect(screen.getByRole("group", { name: /Your size/ })).toHaveTextContent("Your size: choose one");
  });

  it("claims the gift with the form values", async () => {
    const claim = vi.spyOn(claimModule, "claimCall").mockResolvedValue({ ok: true });
    await page();
    fireEvent.click(screen.getByRole("radio", { name: "Rose" }));
    fireEvent.click(screen.getByRole("radio", { name: "M" }));
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(claim).toHaveBeenCalledWith("t", { colorways: ["Rose"], sizes: ["M"], extras: {}, address: { name: "Ana", line1: "12 Main St", line2: "", city: "Atlanta", state: "GA", zip: "30303" } }));
  });

  it("asks for robe and slipper sizes when the Call holds them", async () => {
    vi.spyOn(viewModule, "callView").mockResolvedValue({ ...open, extras: tiers[2].extras });
    const claim = vi.spyOn(claimModule, "claimCall").mockResolvedValue({ ok: true });
    await page();
    fireEvent.click(within(screen.getByRole("group", { name: /Your robe size/ })).getByRole("radio", { name: "S/M" }));
    fireEvent.click(within(screen.getByRole("group", { name: /Your slipper size/ })).getByRole("radio", { name: "M (7 to 9)" }));
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(claim).toHaveBeenCalledWith("t", expect.objectContaining({ extras: { Robe: "S/M", Slippers: "M (7 to 9)" } })));
  });

  it("speaks of colors and sizes when there is more than one to choose", async () => {
    vi.spyOn(viewModule, "callView").mockResolvedValue({ ...open, pieces: [romper, dress] });
    await page();
    expect(screen.getByText("Choose your colors and sizes, and where to send it.")).toBeInTheDocument();
  });

  it("says who sent the gift before the photos, so phones show it first", async () => {
    await page();
    const headline = screen.getByRole("heading", { level: 1 });
    expect(headline.compareDocumentPosition(screen.getByRole("img", { name: "The Romper" })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("confirms a claimed gift with the city", async () => {
    vi.spyOn(claimModule, "claimCall").mockResolvedValue({ ok: true });
    await page();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    expect(await screen.findByText("It's yours. We'll send it to Atlanta, GA.")).toBeInTheDocument();
  });

  it("shows a refused claim as an alert", async () => {
    vi.spyOn(claimModule, "claimCall").mockImplementation(() => new Promise((done) => setTimeout(() => done({ ok: false, message: "Choose your size." }), 50)));
    await page();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Choose your size."));
  });

  it("keeps the address they typed when a claim is refused", async () => {
    vi.spyOn(claimModule, "claimCall").mockResolvedValue({ ok: false, message: "Enter a 5 digit ZIP code." });
    await page();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Enter a 5 digit ZIP code."));
    expect(screen.getByLabelText("Street address")).toHaveValue("12 Main St");
    expect(screen.getByLabelText("City")).toHaveValue("Atlanta");
  });

  it("clears the old reason when they try again", async () => {
    const claim = vi.spyOn(claimModule, "claimCall").mockResolvedValueOnce({ ok: false, message: "Choose your size." });
    claim.mockImplementationOnce(() => new Promise(() => {}));
    await page();
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Choose your size."));
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(screen.getByRole("alert")).toBeEmptyDOMElement());
    expect(screen.getByRole("button", { name: "Claiming…" })).toBeDisabled();
  });
});

describe("Claim page for a Call with several pieces", () => {
  beforeEach(() => vi.spyOn(viewModule, "callView").mockResolvedValue({ ...open, pieces: [romper, dress] }));

  it("headlines the Call without naming the tier", async () => {
    await page();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Mia sent you a Boujie Call");
    expect(within(within(screen.getByRole("main")).getByRole("list")).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["The Romper", "The Slip Dress"]);
  });

  it("asks for a colour and a size for each piece and claims with both", async () => {
    const claim = vi.spyOn(claimModule, "claimCall").mockResolvedValue({ ok: true });
    await page();
    fireEvent.click(within(screen.getByRole("group", { name: /The Romper, your color/ })).getByRole("radio", { name: "Mocha" }));
    fireEvent.click(within(screen.getByRole("group", { name: /The Romper, your size/ })).getByRole("radio", { name: "M" }));
    fireEvent.click(within(screen.getByRole("group", { name: /The Slip Dress, your color/ })).getByRole("radio", { name: "After Dark" }));
    fireEvent.click(within(screen.getByRole("group", { name: /The Slip Dress, your size/ })).getByRole("radio", { name: "L" }));
    fill();
    fireEvent.click(screen.getByRole("button", { name: "Claim my gift" }));
    await waitFor(() => expect(claim).toHaveBeenCalledWith("t", expect.objectContaining({ colorways: ["Mocha", "After Dark"], sizes: ["M", "L"] })));
  });
});

describe("Claim page states", () => {
  it.each([
    ["claimed", "This gift has already been claimed."],
    ["expired", "This gift link has expired."],
    ["closed", "Claiming opens soon."],
  ] as const)("explains a %s link without a form", async (state, text) => {
    vi.spyOn(viewModule, "callView").mockResolvedValue({ state });
    await page();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Claim my gift" })).toBeNull();
  });

  it("answers not found for a link that matches no gift", async () => {
    vi.spyOn(viewModule, "callView").mockResolvedValue({ state: "missing" });
    await expect(page()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("keeps claim links out of search engines", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
