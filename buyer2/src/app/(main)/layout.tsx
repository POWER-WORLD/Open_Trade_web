import type { ReactNode } from "react";

import { Footer } from "@/components/layout/footer/Footer";
import { NavbarShell } from "@/components/layout/navbar/NavbarShell";
import { AuthProvider } from "@/contexts/AuthContext";
import { MarketplaceCategoryProvider } from "@/store/marketplaceCategoryContext";

export default function MainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <AuthProvider>
      <MarketplaceCategoryProvider>
        <NavbarShell />
        {children}
        <Footer />
      </MarketplaceCategoryProvider>
    </AuthProvider>
  );
}