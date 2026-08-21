import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-50 text-slate-900 font-sans selection:bg-slate-900 selection:text-white">
      <div className="relative min-h-screen">{children}</div>
    </div>
  );
}
