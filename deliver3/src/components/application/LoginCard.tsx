"use client";

import type { FormEvent } from "react";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  UserCheck,
  Eye,
  EyeOff,
  ShieldCheck,
  Truck,
  Wrench,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ShieldAlert
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { loginEmployee, updateInitialPassword } from "@/services/applications";
import { useAuthStore } from "@/store/authStore";
import type { ApplicationRole } from "@/types/application";
import type { AccountStatus } from "@/types/auth";
import { cn } from "@/lib/utils";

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
  const setSession = useAuthStore((state) => state.setSession);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [employeeId, setEmployeeId] = useState(initialEmployeeId);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<ApplicationRole>(initialRole);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [message, setMessage] = useState<string | null>(null);

  // Forced First-Time Password Change States
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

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
      const result = await loginEmployee({ employeeId: employeeId.trim(), password, role });

      // If account requires one-time temporary password update
      if (result.mustChangePassword) {
        setIsChangingPassword(true);
        setStatus("idle");
        setMessage("One-time temporary password verified. Please set your permanent password to continue.");
        return;
      }

      setSession({
        token: result.token,
        profile: {
          id: result.employeeId,
          employeeId: result.employeeId,
          name: result.name,
          role: result.role,
          status: (result.status as AccountStatus) || "active",
        },
      });
      setStatus("success");
      setMessage(`Login successful. ${result.role === "delivery-agent" ? "Delivery Ops" : "Service Console"} access granted.`);
      onSuccess?.({ token: result.token, role: result.role, employeeId: result.employeeId, status: result.status });
      router.push(result.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Unable to authenticate. Please verify credentials.");
    }
  }

  async function handlePasswordUpdateSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      setStatus("error");
      setMessage("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatus("error");
      setMessage("New passwords do not match. Please verify.");
      return;
    }
    if (newPassword === password) {
      setStatus("error");
      setMessage("New password must be different from your temporary password.");
      return;
    }

    setStatus("loading");
    setMessage(null);

    try {
      const updated = await updateInitialPassword({
        employeeId: employeeId.trim(),
        currentPassword: password,
        newPassword,
        role,
      });

      setSession({
        token: updated.token,
        profile: {
          id: updated.employeeId,
          employeeId: updated.employeeId,
          name: updated.name,
          role: updated.role,
          status: (updated.status as AccountStatus) || "active",
        },
      });
      setStatus("success");
      setMessage("Permanent password set successfully! Redirecting to your dashboard...");
      onSuccess?.({ token: updated.token, role: updated.role, employeeId: updated.employeeId, status: updated.status });

      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = setTimeout(() => {
        router.push(updated.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard");
      }, 700);
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Failed to update password. Please try again.");
    }
  }

  return (
    <Card className="overflow-hidden border border-slate-200 bg-white shadow-xl rounded-3xl">
      {/* Header Banner */}
      <div className="border-b border-amber-200/60 bg-gradient-to-b from-amber-50/70 via-white to-slate-50/40 px-6 py-6 sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-900 shadow-2xs">
              {isChangingPassword ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                  First-Time Setup
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                  Employee Portal
                </>
              )}
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {isChangingPassword ? "Set Permanent Password" : "Sign In"}
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              {isChangingPassword
                ? "You signed in with a one-time temporary password. Set your personal password below."
                : "Enter your verified employee ID and password to access your dashboard."}
            </p>
          </div>

          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-sm">
            {isChangingPassword ? <KeyRound className="h-6 w-6 text-amber-600" /> : <UserCheck className="h-6 w-6" />}
          </div>
        </div>
      </div>

      {/* Status Message */}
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
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            ) : status === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-white mt-0.5" />
            ) : (
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
            )}
            <span className="leading-relaxed font-medium">{message}</span>
          </div>
        </div>
      ) : null}

      {/* VIEW 1: REGULAR LOGIN FORM */}
      {!isChangingPassword ? (
        <form className="space-y-6 p-6 sm:p-8" onSubmit={handleLoginSubmit}>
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
                  "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 group cursor-pointer",
                  role === "delivery-agent"
                    ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                    : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
                    role === "delivery-agent" ? "bg-white/90 text-slate-950 font-bold" : "bg-amber-50 text-amber-600"
                  )}
                >
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Delivery Agent</p>
                  <p className={cn("text-[11px]", role === "delivery-agent" ? "text-slate-900/80" : "text-slate-500")}>Logistics & Packages</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole("service-executor")}
                className={cn(
                  "flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 group cursor-pointer",
                  role === "service-executor"
                    ? "border-amber-500/80 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 shadow-xs"
                    : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-amber-300 hover:bg-amber-50/70"
                )}
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-200",
                    role === "service-executor" ? "bg-white/90 text-slate-950 font-bold" : "bg-amber-50 text-amber-600"
                  )}
                >
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-bold">Service Executor</p>
                  <p className={cn("text-[11px]", role === "service-executor" ? "text-slate-900/80" : "text-slate-500")}>On-Demand Services</p>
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
                  placeholder="e.g. DLV-001 or email@example.com"
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30"
                  required
                />
              </div>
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
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 pr-12 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 font-mono"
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
            className="relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 py-4 font-bold text-slate-950 shadow-sm transition-all duration-200 hover:brightness-105 active:scale-[0.99] disabled:opacity-50"
            disabled={status === "loading"}
          >
            <div className="relative z-10 flex items-center justify-center gap-2">
              <Lock className="h-4 w-4" />
              <span>{status === "loading" ? "Verifying..." : "Sign In to Console"}</span>
              <ArrowRight className="h-4 w-4" />
            </div>
          </Button>
        </form>
      ) : (
        /* VIEW 2: FIRST-TIME PERMANENT PASSWORD UPDATE FORM */
        <form className="space-y-6 p-6 sm:p-8" onSubmit={handlePasswordUpdateSubmit}>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5 text-sm text-amber-950">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Initial Password Change Required
            </p>
            <p>
              Your temporary password allows single-use verification. Please create a strong permanent password to safeguard your account.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
                Employee ID
              </label>
              <div className="relative mt-2">
                <input
                  type="text"
                  value={employeeId}
                  disabled
                  className="w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3.5 text-sm font-mono text-slate-700 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
                New Permanent Password
              </label>
              <div className="relative mt-2">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 pr-12 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 font-mono"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition-colors"
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.2em] text-slate-600">
                Confirm Permanent Password
              </label>
              <div className="relative mt-2">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new permanent password"
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-3.5 pr-12 text-sm text-slate-900 placeholder-slate-400 transition-all duration-200 focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-400/30 font-mono"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              type="submit"
              className="relative w-full overflow-hidden rounded-2xl bg-emerald-600 hover:bg-emerald-700 py-4 font-bold text-white shadow-lg transition-all duration-200 active:scale-[0.99] disabled:opacity-50"
              disabled={status === "loading"}
            >
              <div className="relative z-10 flex items-center justify-center gap-2">
                <KeyRound className="h-4 w-4" />
                <span>{status === "loading" ? "Updating..." : "Save Password & Enter Dashboard"}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Button>

            <button
              type="button"
              onClick={() => {
                setIsChangingPassword(false);
                setStatus("idle");
                setMessage(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 py-2 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Sign In</span>
            </button>
          </div>
        </form>
      )}
    </Card>
  );
}