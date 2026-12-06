import type { ReactNode } from "react";

import AuthFooter from "@/components/layout/AuthFooter";
import AuthHeader from "@/components/layout/AuthHeader";
import type { PortalRole } from "@/lib/domain";

export default function AuthLayout({
  children,
  initialPortalRole = null,
}: {
  children: ReactNode;
  initialPortalRole?: PortalRole | null;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[radial-gradient(circle_at_top_left,_#fef3c7_0%,_#ffffff_45%,_#f8fafc_100%)] text-slate-900 antialiased selection:bg-amber-100 selection:text-slate-950">
      {/* Subtle Ambient Brand Glow matching buyer2 */}
      <div
        className="pointer-events-none absolute -left-16 top-24 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 bottom-24 h-64 w-64 rounded-full bg-orange-400/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Top Header & Navigation */}
      <AuthHeader initialPortalRole={initialPortalRole} />

      {/* Main Content */}
      <main
        id="main-content"
        className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="w-full max-w-7xl">{children}</div>
      </main>

      {/* Unified Footer */}
      <AuthFooter />
    </div>
  );
}
