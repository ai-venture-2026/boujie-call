import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/policy-page";
import { getHelp } from "@/lib/help";

export const metadata: Metadata = { title: "Shipping Policy | Boujie Call", alternates: { canonical: "/shipping" } };

export default function ShippingPage() {
  const policy = getHelp().shipping;
  if (!policy) notFound();
  return <PolicyPage title="Shipping Policy" policy={policy} />;
}
