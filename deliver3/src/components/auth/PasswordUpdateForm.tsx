"use client";

import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  ShieldAlert,
  Truck,
  User,
  Wrench,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ROUTES } from "@/constants/routes";
import { getPortalConfig } from "@/lib/domain";
import { readSessionCookies } from "@/lib/session";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/authStore";
import type { OpsRole } from "@/types/auth";

export interface PasswordUpdateFormProps {
  onSuccess?: (role: OpsRole) => void;
}

export default function PasswordUpdateForm({ onSuccess }: PasswordUpdateFormProps) {
  const router = useRouter();
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    profile,
    token,
    mustChangePassword,
    pendingTemporaryPassword,
    hydrateSession,
    updatePassword,
    logout,
  } = useAuthStore(
    useShallow((state) => ({
      profile: state.profile,
      token: state.token,
      mustChangePassword: state.mustChangePassword,
      pendingTemporaryPassword: state.pendingTemporaryPassword,
      hydrateSession: state.hydrateSession,
      updatePassword: state.updatePassword,
      logout: state.logout,
    }))
  );

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const cookies = readSessionCookies();
    const activeToken = token || cookies.token;

    if (!activeToken) {
      router.replace(ROUTES.login);
      return;
    }

    if (!profile && activeToken) {
      void hydrateSession(activeToken);
    }

    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, [hydrateSession, profile, router, token]);

  useEffect(() => {
    if (profile && !mustChangePassword && !readSessionCookies().mustChangePassword && status !== "success") {
      const destination =
        profile.role === "delivery-agent" ? ROUTES.delivery.dashboard : ROUTES.executor.dashboard;
      router.replace(destination);
    }
  }, [mustChangePassword, profile, router, status]);

  const activeRole: OpsRole =
    profile?.role ??
    (readSessionCookies().role === "service-executor" ? "service-executor" : "delivery-agent");
  const portalConfig = getPortalConfig(activeRole);
  const isDelivery = activeRole === "delivery-agent";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!newPassword || newPassword.length < 6) {
      setStatus("error");
      setErrorMessage("New password must be at least 6 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatus("error");
      setErrorMessage("New passwords do not match. Please verify.");
      return;
    }

    if (pendingTemporaryPassword && newPassword === pendingTemporaryPassword) {
      setStatus("error");
      setErrorMessage("New password must be different from your single-use temporary password.");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    try {
      const session = await updatePassword({
        newPassword,
        currentPassword: pendingTemporaryPassword ?? undefined,
        employeeId: profile?.employeeId,
        role: activeRole,
      });

      setStatus("success");
      onSuccess?.(session.profile.role);

      const destination =
        session.profile.role === "delivery-agent"
          ? ROUTES.delivery.dashboard
          : ROUTES.executor.dashboard;

      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
      redirectTimerRef.current = setTimeout(() => {
        router.replace(destination);
      }, 600);
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to update password. Please verify your session and try again."
      );
    }
  }

  function handleSignOut() {
    logout();
    router.replace(ROUTES.login);
  }

  return (
    <div className="mx-auto w-full max-w-xl py-6 sm:py-10">
      <Card className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-10">
        <div className="mb-6 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-amber-900">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
              <span>Required Security Step</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-700">
              {isDelivery ? (
                <Truck className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Wrench className="h-3.5 w-3.5 text-blue-600" />
              )}
              <span>{portalConfig.portalName}</span>
            </div>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Set Your Permanent Password
          </h1>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            Your single-use temporary password has been verified and consumed. Create a permanent
            password before accessing your operational dashboard.
          </p>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs font-medium text-rose-900 sm:text-sm"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        ) : null}

        {status === "success" ? (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs font-semibold text-emerald-900 sm:text-sm"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Permanent password saved. Entering your operational console...</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              {portalConfig.identifierLabel}
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <User className="h-4 w-4" />
              </div>
              <input
                type="text"
                value={profile?.employeeId || profile?.email || "Authenticated Account"}
                disabled
                className="w-full cursor-not-allowed rounded-2xl border border-slate-200 bg-slate-100 py-3.5 pl-11 pr-4 font-mono text-sm font-semibold text-slate-700"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              New Permanent Password
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full rounded-2xl border border-slate-300 bg-white py-3.5 pl-11 pr-11 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 transition-colors hover:text-slate-700"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Confirm Permanent Password
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new permanent password"
                autoComplete="new-password"
                minLength={6}
                required
                className="w-full rounded-2xl border border-slate-300 bg-white py-3.5 pl-11 pr-11 font-mono text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 transition-colors hover:text-slate-700"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <Button
              type="submit"
              disabled={status === "loading" || status === "success"}
              className={cn(
                "w-full rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition-all duration-200",
                isDelivery
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-900/10"
                  : "bg-blue-600 hover:bg-blue-700 shadow-blue-900/10"
              )}
            >
              {status === "loading" ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Saving Permanent Password...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <KeyRound className="h-4 w-4" />
                  <span>Save Password & Enter Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out & Switch Account</span>
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
