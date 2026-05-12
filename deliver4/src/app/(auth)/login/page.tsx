"use client";

import { useState } from "react";

import type { OpsRole } from "@/types/auth";
import RoleSelector from "@/components/auth/RoleSelector";
import LoginForm from "@/components/auth/LoginForm";

export default function LoginPage() {
  const [role, setRole] = useState<OpsRole>("delivery-agent");

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Secure login</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-100">Select your operational role</h2>
        <p className="mt-2 text-sm text-slate-400">
          Delivery agents and service executors use separate control surfaces for task execution.
        </p>
      </div>

      <RoleSelector value={role} onChange={setRole} />
      <LoginForm role={role} />
    </div>
  );
}
