import type { ReactNode } from "react";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";

type DashboardLayoutProps = {
  children: ReactNode;
  sidebar?: ReactNode;
  trending?: ReactNode;
};

export function DashboardLayout({ children, sidebar, trending }: DashboardLayoutProps) {
  return (
    <MainSiteShell sidebar={sidebar} trending={trending}>
      {children}
    </MainSiteShell>
  );
}
