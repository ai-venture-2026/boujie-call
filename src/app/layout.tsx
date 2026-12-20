import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { indexing, SITE_URL } from "@/lib/content";
import { HolidayBar } from "@/components/holiday-bar";
import { JsonLd } from "@/components/json-ld";
import { siteLd } from "@/lib/schema";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
});

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "Boujie Call", type: "website", url: "./" },
  twitter: { card: "summary_large_image" },
  title: "Boujie Call | Luxury nightwear gift sets",
  description: "Luxury nightwear gift boxes from $75, with your personal note, in our blush box with black satin ribbon. Slip dresses, sets and rompers, shipped in the US.",
  robots: indexing(process.env),
};

// cover lets the phone quick add bar read the home bar inset.
export const viewport: Viewport = { viewportFit: "cover" };

// Pages built ahead of time refresh within a minute, so the holiday bar changes at each cutoff.
export const revalidate = 60;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dmSans.variable}`}>
      <body>
        <JsonLd data={siteLd()} />
        <HolidayBar />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
