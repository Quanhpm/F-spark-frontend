import type { Metadata } from "next";

import { AboutPage } from "@/modules/legal";

export const metadata: Metadata = {
  title: "About | F-Spark",
  description:
    "F-Spark is the project workspace for the EXE101 and EXE201 courses at FPT University.",
};

export default function AboutRoute() {
  return <AboutPage />;
}
