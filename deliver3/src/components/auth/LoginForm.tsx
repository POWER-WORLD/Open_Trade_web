"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useShallow } from "zustand/react/shallow";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthStore } from "@/store/authStore";
import { ROUTES } from "@/constants/routes";
import RoleSelector from "@/components/auth/RoleSelector";
import type { OpsRole } from "@/types/auth";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<OpsRole>("delivery-agent");
  const { login, status, error, profile } = useAuthStore(
    useShallow((state) => ({
      login: state.login,
      status: state.status,
      error: state.error,
      profile: state.profile,
    }))
  );

  useEffect(() => {
    if (status === "authenticated" && profile) {
      const destination =
        profile.role === "delivery-agent" ? ROUTES.delivery.dashboard : ROUTES.executor.dashboard;
      router.push(destination);
    }
  }, [profile, router, status]);

  const denied = searchParams.get("denied");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await login({ employeeId, password, role });
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      {denied ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          Access denied. Please authenticate with the correct employee account.
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      ) : null}

      <div>
        <label className="text-xs uppercase tracking-[0.26em] text-slate-400">Employee ID or Email</label>
        <Input
          value={employeeId}
          onChange={(event) => setEmployeeId(event.target.value)}
          placeholder="e.g. EMP-1001 or email@example.com"
          className="mt-2"
          required
        />
      </div>

      <div>
        <label className="text-xs uppercase tracking-[0.26em] text-slate-400">Role</label>
        <div className="mt-2">
          <RoleSelector value={role} onChange={(r: OpsRole) => setRole(r)} />
        </div>
      </div>

      <div>
        <label className="text-xs uppercase tracking-[0.26em] text-slate-400">Password</label>
        <Input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Enter secure password"
          className="mt-2"
          required
        />
      </div>

      <Button type="submit" className="w-full" disabled={status === "loading"}>
        {status === "loading" ? "Signing in..." : "Access Ops Console"}
      </Button>

      <p className="text-center text-xs text-slate-400">
        Need access? Reach out to the Ops admin team for onboarding.
      </p>
    </form>
  );
}
