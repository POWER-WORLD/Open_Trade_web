"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, UserCheck } from "lucide-react";

import RoleSelector from "@/components/auth/RoleSelector";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { loginEmployee } from "@/services/applications";
import { setSessionCookies } from "@/lib/session";
import type { ApplicationRole } from "@/types/application";

interface LoginCardProps {
  onSuccess?: (session: { token: string; role: string; employeeId: string; status: string }) => void;
}

export default function LoginCard({ onSuccess }: LoginCardProps) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<ApplicationRole>("delivery-agent");
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("loading");
    setMessage(null);

    try {
      const result = await loginEmployee({ employeeId, password, role });
      setSessionCookies(result.token, result.role);
      setStatus("success");
      setMessage(`Login successful. ${result.role === "delivery-agent" ? "Delivery" : "Service"} access granted.`);
      onSuccess?.({ token: result.token, role: result.role, employeeId: result.employeeId, status: result.status });
      router.push(result.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to authenticate.");
    }
  }

  return (
    <Card className="overflow-hidden border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/72 p-0 shadow-[0_18px_45px_rgba(2,6,23,0.28)]">
      <div className="border-b border-[color:var(--color-border)] bg-[linear-gradient(135deg,rgba(33,212,195,0.08),rgba(15,23,42,0.12))] px-5 py-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.34em] text-slate-500">Approved employee access</p>
            <h3 className="mt-2 text-xl font-semibold text-slate-100">Login</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">Use the employee ID and password issued after admin approval.</p>
          </div>
          <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 p-3 text-[color:var(--color-brand)]">
            <UserCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/50 px-3 py-3 text-xs text-slate-400">
            Approved only
          </div>
          <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/50 px-3 py-3 text-xs text-slate-400">
            Role-aware routing
          </div>
          <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/50 px-3 py-3 text-xs text-slate-400">
            Activation required
          </div>
        </div>
      </div>

      <form className="space-y-4 p-5" onSubmit={handleSubmit}>
        {message ? (
          <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/60 px-4 py-3 text-sm text-slate-300">
            {message}
          </div>
        ) : null}

        <div>
          <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Employee ID or Email</label>
          <Input
            value={employeeId}
            onChange={(event) => setEmployeeId(event.target.value)}
            placeholder="DLV-2026-0001 or name@example.com"
            className="mt-2"
            required
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Role</label>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Pick the account type that matches your approval before signing in.
          </p>
          <div className="mt-3">
            <RoleSelector value={role} onChange={setRole} />
          </div>
        </div>

        <div>
          <label className="text-xs uppercase tracking-[0.24em] text-slate-500">Password</label>
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Secure password"
            className="mt-2"
            required
          />
        </div>

        <Button type="submit" className="w-full" disabled={status === "loading"}>
          <Lock className="h-4 w-4" />
          {status === "loading" ? "Signing in..." : "Access console"}
        </Button>
      </form>
    </Card>
  );
}