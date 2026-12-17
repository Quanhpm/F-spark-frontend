import type { ReactNode } from "react";

import { AppShell } from "@/shared/components";

type StaffLayoutProps = Readonly<{
  children: ReactNode;
}>;

export default function StaffLayout({ children }: StaffLayoutProps) {
  return <AppShell role="STAFF">{children}</AppShell>;
}
