import type { Metadata } from "next";

import { PrivacyPolicyPage } from "@/modules/legal";

export const metadata: Metadata = {
  title: "Privacy Policy | F-Spark",
  description: "How F-Spark collects, uses, stores and shares personal data, including Google user data.",
};

export default function PrivacyRoute() {
  return <PrivacyPolicyPage />;
}
