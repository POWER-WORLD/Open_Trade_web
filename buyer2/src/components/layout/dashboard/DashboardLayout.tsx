import { memo, type ReactNode } from "react";

import { MainSiteShell } from "@/components/layout/site/MainSiteShell";

type DashboardLayoutProps = {
  children: ReactNode;
  sidebar?: ReactNode;
  trending?: ReactNode;
};

export const DashboardLayout = memo(function DashboardLayout({ children, sidebar, trending }: DashboardLayoutProps) {
  return (
    <MainSiteShell sidebar={sidebar} trending={trending}>
      {children}
    </MainSiteShell>
  );
});
