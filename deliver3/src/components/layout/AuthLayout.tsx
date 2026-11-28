import type { ReactNode } from "react";
import type { PortalRole } from "@/lib/domain";
import AuthHeader from "./AuthHeader";
import AuthFooter from "./AuthFooter";

export default function AuthLayout({
  children,
  initialPortalRole = null,
}: {
  children: ReactNode;
  initialPortalRole?: PortalRole | null;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans selection:bg-slate-900 selection:text-white antialiased">
      {/* Subtle modern background grid */}
      <div 
        className="pointer-events-none absolute inset-0 opacity-[0.4] [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px]" 
        aria-hidden="true" 
      />

      {/* Top Header */}
      <AuthHeader initialPortalRole={initialPortalRole} />

      {/* Main Content */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="w-full max-w-7xl">
          {children}
        </div>
      </main>

      {/* Clean Footer */}
      <AuthFooter />
    </div>
  );
}
