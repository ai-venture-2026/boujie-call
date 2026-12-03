import Link from "next/link";
import { holidayLine } from "@/lib/content";

export function HolidayBar({ now = new Date() }: { now?: Date }) {
  const line = holidayLine(now);
  if (!line) return null;
  return (
    <Link
      href="/shipping"
      className="block bg-dusty px-6 py-2 text-center text-[13px] leading-5 text-ribbon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ribbon"
    >
      {line}
    </Link>
  );
}
