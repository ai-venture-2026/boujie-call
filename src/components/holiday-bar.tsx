import Link from "next/link";
import { holidayLines } from "@/lib/content";

// One fixed height (set in globals.css as --holiday-bar) so first-screen heroes can subtract it.
export function HolidayBar({ now = new Date() }: { now?: Date }) {
  const lines = holidayLines(now);
  if (!lines) return null;
  return (
    <Link
      href="/shipping"
      data-holiday-bar
      className="flex h-12 items-center justify-center bg-dusty px-6 text-center text-[13px] leading-5 text-ribbon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ribbon lg:h-9"
    >
      <span className="lg:hidden">{lines.short}</span>
      <span className="hidden lg:inline">{lines.line}</span>
    </Link>
  );
}
