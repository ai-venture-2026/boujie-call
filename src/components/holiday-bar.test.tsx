import { render, screen } from "@testing-library/react";
import { HolidayBar } from "./holiday-bar";
import { offerNote } from "@/lib/bag";

describe("Holiday bar", () => {
  it("links the season line to the Shipping Policy", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByRole("link", { name: /Order by Dec 14 for Christmas delivery/ })).toHaveAttribute("href", "/shipping");
  });

  it("shows a focus ring for keyboard users", () => {
    render(<HolidayBar now={new Date("2026-12-10T15:00:00Z")} />);
    expect(screen.getByRole("link")).toHaveClass("focus-visible:outline-2");
  });

  it("renders nothing after the season", () => {
    const { container } = render(<HolidayBar now={new Date("2026-12-21T12:00:00Z")} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("leaves the bag's free shipping notes off", () => {
    expect(offerNote(1)).toBeNull();
  });
});
