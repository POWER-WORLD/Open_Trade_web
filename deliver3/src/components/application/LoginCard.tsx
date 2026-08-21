"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, UserCheck, Eye, EyeOff, ShieldCheck, Truck, Wrench, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { loginEmployee } from "@/services/applications";
import { setSessionCookies } from "@/lib/session";
import type { ApplicationRole } from "@/types/application";
import { cn } from "@/lib/utils";

interface LoginCardProps {
  onSuccess?: (session: { token: string; role: string; employeeId: string; status: string }) => void;
}

export default function LoginCard({ onSuccess }: LoginCardProps) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      setMessage(`Login successful. ${result.role === "delivery-agent" ? "Delivery Ops" : "Service Console"} access granted.`);
      onSuccess?.({ token: result.token, role: result.role, employeeId: result.employeeId, status: result.status });
      router.push(result.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to authenticate. Please verify credentials.");
    }
  }

  return (
    <Card className="overflow-hidden border border-slate-200 bg-white shadow-xl rounded-3xl">
      {/* Header Banner */}
      <div className="border-b border-slate-200 bg-slate-50/80 px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-800 shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-900" />
              Employee Portal
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Sign In
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              Enter your verified employee ID and password to access your dashboard.
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
            <UserCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Form Content */}
      <form className="space-y-6 p-6 sm:p-8" onSubmit={handleSubmit}>
        {message ? (
          <div className={cn(
            "flex items-start gap-3 rounded-2xl border p-4 text-sm transition-all duration-300",
            status === "error"
              ? "border-slate-300 bg-slate-100 text-slate-900"
              : status === "success"
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-slate-50 text-slate-800"
          )}>
            {status === "error" ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-slate-900 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-white mt-0.5" />
            )}
            <span className="leading-relaxed font-medium">{message}</span>
          </div>
        ) : null}

        {/* Role Selector Tabs */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
            Account Role
          </label>
          <div className="mt-2.5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("delivery-agent")}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 group",
                role === "delivery-agent"
                  ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
              )}
            >
              <div className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
                role === "delivery-agent" ? "bg-white text-slate-900 font-bold" : "bg-slate-200 text-slate-700"
              )}>
                <Truck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">Delivery Agent</p>
                <p className={cn("text-[11px]", role === "delivery-agent" ? "text-slate-300" : "text-slate-500")}>Logistics & Packages</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setRole("service-executor")}
              className={cn(
                "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 group",
                role === "service-executor"
                  ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
              )}
            >
              <div className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
                role === "service-executor" ? "bg-white text-slate-900 font-bold" : "bg-slate-200 text-slate-700"
              )}>
                <Wrench className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">Service Executor</p>
                <p className={cn("text-[11px]", role === "service-executor" ? "text-slate-300" : "text-slate-500")}>On-Demand Services</p>
              </div>
            </button>
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
              Employee ID or Email
            </label>
            <div className="relative mt-2">
              <input
                type="text"
                value={employeeId}
                onChange={(event) => setEmployeeId(event.target.value)}
                placeholder="e.g. EMP-1001 or email@example.com"
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
              Password
            </label>
            <div className="relative mt-2">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3.5 pr-12 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          className="relative w-full overflow-hidden rounded-2xl bg-slate-900 py-4 font-bold text-white shadow-lg transition-all duration-200 hover:bg-black active:scale-[0.99] disabled:opacity-50"
          disabled={status === "loading"}
        >
          <div className="relative z-10 flex items-center justify-center gap-2">
            <Lock className="h-4 w-4" />
            <span>{status === "loading" ? "Signing in..." : "Sign In to Console"}</span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </Button>
      </form>
    </Card>
  );
}