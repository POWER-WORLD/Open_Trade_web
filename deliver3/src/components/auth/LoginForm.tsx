"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import type { OpsRole } from "@/types/auth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuthStore } from "@/store/authStore";
import { ROUTES } from "@/constants/routes";

interface LoginFormProps {
  role: OpsRole;
}

export default function LoginForm({ role }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const { login, status, error, profile } = useAuthStore();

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
    await login({ role, employeeId, password });
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      {denied ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          Access denied. Please authenticate with the correct role.
        </div>
      ) : null}
      {error ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      ) : null}

      <div>
        <label className="text-xs uppercase tracking-[0.26em] text-slate-400">Employee ID</label>
        <Input
          value={employeeId}
          onChange={(event) => setEmployeeId(event.target.value)}
          placeholder="OT-EMP-204"
          className="mt-2"
          required
        />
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
