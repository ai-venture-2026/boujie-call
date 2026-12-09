import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/policy-page";
import { getHelp } from "@/lib/help";

export const metadata: Metadata = { title: "Refunds and Exchanges | Boujie Call", alternates: { canonical: "/refunds" } };

export default function RefundsPage() {
  const policy = getHelp().refunds;
  if (!policy) notFound();
  return <PolicyPage title="Refunds and Exchanges" policy={policy} />;
}
