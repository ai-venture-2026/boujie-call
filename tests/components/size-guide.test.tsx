import { render, screen } from "@testing-library/react";
import { SizeGuide } from "@/components/size-guide";

describe("Size guide", () => {
  it("says Not measured where a chart has no value for a size", () => {
    render(<SizeGuide sizes={["S", "M"]} tables={[{ title: null, columns: ["Bust"], chart: { S: ["13.8 / 35"] } }]} />);
    expect(screen.getByText("Not measured")).toBeInTheDocument();
  });

  it("shows a measured value as inches and cm", () => {
    render(<SizeGuide sizes={["S"]} tables={[{ title: null, columns: ["Bust"], chart: { S: ["13.8 / 35"] } }]} />);
    // The guide's table lives in a closed dialog, so role queries must include hidden content.
    expect(screen.getByRole("cell", { hidden: true })).toHaveTextContent("13.8 / 35");
  });
});
