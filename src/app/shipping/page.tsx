import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/policy-page";
import { getHelp } from "@/lib/help";

export const metadata: Metadata = {
  title: "Shipping Policy | Boujie Call",
  description: "US shipping from Boujie Call: standard $10 in 3 to 7 business days, free on $70 or more and with gift boxes. Expedited $18 in 1 to 3 business days.",
  alternates: { canonical: "/shipping" },
};

export default function ShippingPage() {
  const policy = getHelp().shipping;
  if (!policy) notFound();
  return <PolicyPage title="Shipping Policy" policy={policy} />;
}
