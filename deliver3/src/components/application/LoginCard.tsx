"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Truck,
  UserCheck,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { ApplicationRole } from "@/types/application";

interface LoginCardProps {
  initialEmployeeId?: string;
  initialRole?: ApplicationRole;
  onSuccess?: (session: { token: string; role: string; employeeId: string; status: string }) => void;
}

export default function LoginCard({
  initialEmployeeId = "",
  initialRole = "delivery-agent",
  onSuccess,
}: LoginCardProps) {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);

  const [employeeId, setEmployeeId] = useState(initialEmployeeId);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<ApplicationRole>(initialRole);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employeeId.trim() || !password.trim()) {
      setStatus("error");
      setMessage("Please enter both your Employee ID / Email and password.");
      return;
    }

    setStatus("loading");
    setMessage(null);

    try {
      const session = await login({ employeeId: employeeId.trim(), password, role });

      if (session.mustChangePassword || session.tokenScope === "password_reset_only") {
        setStatus("success");
        router.replace(ROUTES.updatePassword);
        return;
      }

      setStatus("success");
      setMessage(
        `Login successful. ${session.profile.role === "delivery-agent" ? "Delivery Ops" : "Service Console"} access granted.`
      );
      onSuccess?.({
        token: session.token,
        role: session.profile.role,
        employeeId: session.profile.employeeId,
        status: session.profile.status,
      });
      router.push(
        session.profile.role === "delivery-agent"
          ? ROUTES.delivery.dashboard
          : ROUTES.executor.dashboard
      );
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to authenticate. Please verify credentials.");
    }
  }

  return (
    <Card className="overflow-hidden border border-slate-200 bg-white shadow-xl rounded-3xl">
      <div className="border-b border-amber-200/60 bg-gradient-to-b from-amber-50/70 via-white to-slate-50/40 px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-900 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>Employee Portal</span>
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Sign In</h3>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              Enter your verified employee ID and password to access your dashboard.
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      {message ? (
        <div className="p-6 pb-0 sm:p-8 sm:pb-0">
          <div
            className={cn(
              "flex items-start gap-3 rounded-2xl border p-4 text-sm transition-all duration-300",
              status === "error"
                ? "border-rose-300 bg-rose-50 text-rose-900"
                : status === "success"
                  ? "border-emerald-900 bg-emerald-900 text-white"
                  : "border-amber-200 bg-amber-50 text-amber-900"
            )}
          >
            {status === "error" ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-white" />
            )}
            <span className="leading-relaxed font-medium">{message}</span>
          </div>
        </div>
      ) : null}

      <form className="space-y-6 p-6 sm:p-8" onSubmit={handleLoginSubmit}>
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
            Account Role
          </label>
          <div className="mt-2.5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("delivery-agent")}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 cursor-pointer",
                role === "delivery-agent"
                  ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70"
              )}
            >
              <Truck className="h-5 w-5 shrink-0" />
              <span className="text-sm font-bold">Delivery Agent</span>
            </button>
            <button
              type="button"
              onClick={() => setRole("service-executor")}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 cursor-pointer",
                role === "service-executor"
                  ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70"
              )}
            >
              <Wrench className="h-5 w-5 shrink-0" />
              <span className="text-sm font-bold">Service Executor</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
              Employee ID or Email
            </label>
            <input
              type="text"
              value={employeeId}
              onChange={(event) => setEmployeeId(event.target.value)}
              placeholder="e.g. DLV-001 or email@example.com"
              className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
                Password
              </label>
              <span className="text-[11px] text-slate-500">Supports temporary password</span>
            </div>
            <div className="relative mt-2">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter login password"
                className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 pr-12 font-mono text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        <Button
          type="submit"
          className="w-full rounded-2xl py-4 text-sm font-bold"
          disabled={status === "loading"}
        >
          <Lock className="h-4 w-4" />
          <span>{status === "loading" ? "Verifying..." : "Sign In to Console"}</span>
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
