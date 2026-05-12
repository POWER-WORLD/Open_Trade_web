"use client";

import { Suspense, useEffect, useState } from "react";

import type { OpsRole } from "@/types/auth";
import RoleSelector from "@/components/auth/RoleSelector";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  const [role, setRole] = useState<OpsRole>("delivery-agent");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Secure login</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-100">Select your operational role</h2>
        <p className="mt-2 text-sm text-slate-400">
          Delivery agents and service executors use separate control surfaces for task execution.
        </p>
      </div>

      {mounted ? (
        <>
          <RoleSelector value={role} onChange={setRole} />
          <Suspense fallback={null}>
            <LoginForm role={role} />
          </Suspense>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-[164px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/60" />
          <div className="h-[164px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/60" />
          <div className="sm:col-span-2 h-[264px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/60" />
        </div>
      )}
    </div>
  );
}
