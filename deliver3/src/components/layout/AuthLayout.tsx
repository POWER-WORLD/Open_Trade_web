import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[color:var(--color-ops-950)]">
      <div className="pointer-events-none absolute inset-0 ops-grid ops-gradient opacity-70" />
      <div className="pointer-events-none absolute left-[-8rem] top-[-8rem] h-72 w-72 rounded-full bg-[color:var(--color-brand)]/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-8rem] right-[-6rem] h-80 w-80 rounded-full bg-[color:var(--color-accent)]/10 blur-3xl" />

      <div className="relative min-h-screen">{children}</div>
    </div>
  );
}
