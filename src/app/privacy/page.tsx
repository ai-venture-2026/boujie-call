import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyPage } from "@/components/policy-page";
import { getHelp } from "@/lib/help";

export const metadata: Metadata = {
  title: "Privacy Policy | Boujie Call",
  description: "What Boujie Call collects when you shop or send a gift, how we use and share it, and your choices, including how to stop marketing emails and texts.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  const policy = getHelp().privacy;
  if (!policy) notFound();
  return <PolicyPage title="Privacy Policy" policy={policy} />;
}
