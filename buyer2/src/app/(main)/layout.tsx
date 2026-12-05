import type { ReactNode } from "react";

import { Footer } from "@/components/layout/footer/Footer";
import { NavbarShell } from "@/components/layout/navbar/NavbarShell";
import { AuthProvider } from "@/contexts/AuthContext";
import { MarketplaceCategoriesProvider } from "@/store/marketplaceCategoriesContext";

export default function MainLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <AuthProvider>
      <MarketplaceCategoriesProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[120] focus:rounded-xl focus:bg-gradient-to-r focus:from-amber-400 focus:to-orange-500 focus:px-4 focus:py-2 focus:text-sm focus:font-extrabold focus:text-slate-950 focus:shadow-xl focus:ring-2 focus:ring-slate-950"
        >
          Skip to main content
        </a>
        <NavbarShell />
        <div id="main-content" tabIndex={-1} className="outline-none">
          {children}
        </div>
        <Footer />
      </MarketplaceCategoriesProvider>
    </AuthProvider>
  );
}
