import { render, screen } from "@testing-library/react";
import { HolidayBar } from "./holiday-bar";
import { getOffer } from "@/lib/products";

describe("Holiday bar", () => {
  it("links the season line to the Shipping Policy", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByRole("link", { name: /Order by Dec 14 for Christmas delivery/ })).toHaveAttribute("href", "/shipping");
  });

  it("shows a focus ring for keyboard users", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByRole("link")).toHaveClass("focus-visible:outline-2");
  });

  it("keeps one height so the first screen can make room for it", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    const bar = screen.getByRole("link");
    expect(bar).toHaveAttribute("data-holiday-bar");
    expect(bar).toHaveClass("h-12", "lg:h-9");
  });

  it("shows the shorter line on phones", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByText("Order by Dec 14 for Christmas delivery, or Dec 18 with expedited shipping.")).toHaveClass("lg:hidden");
  });

  it("shows the full line from laptop width", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByText(/^10 Days of Christmas, Dec 10 to 19/)).toHaveClass("hidden", "lg:inline");
  });

  it("renders nothing after the season", () => {
    const { container } = render(<HolidayBar now={new Date("2026-12-21T12:00:00Z")} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("leaves the promotional line off", () => {
    render(<HolidayBar now={new Date("2026-12-11T12:00:00Z")} />);
    expect(getOffer()).toBeNull();
  });
});
