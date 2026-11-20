"use client";

import type { FormEvent } from "react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  Truck,
  Wrench,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Sparkles,
  KeyRound,
  ShieldAlert,
  ArrowUpRight,
  Clock,
  Layers,
  MapPin
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { loginEmployee, updateInitialPassword } from "@/services/applications";
import { setSessionCookies } from "@/lib/session";
import type { ApplicationRole, ApplicationLoginResult } from "@/types/application";
import { cn } from "@/lib/utils";
import { detectPortalRole, getPortalConfig } from "@/lib/domain";

export interface LoginPageContentProps {
  initialRole?: ApplicationRole;
  forcedRole?: ApplicationRole | null;
  lockRole?: boolean;
}

export default function LoginPageContent({
  initialRole,
  forcedRole,
  lockRole: lockRoleProp,
}: LoginPageContentProps) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<ApplicationRole>(initialRole || forcedRole || "delivery-agent");
  const [isLockedToDomain, setIsLockedToDomain] = useState<boolean>(Boolean(lockRoleProp || forcedRole));
  const [status, setStatus] = useState<"idle" | "loading" | "error" | "success">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Forced First-Time Password Change States
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pendingSession, setPendingSession] = useState<ApplicationLoginResult | null>(null);

  // Client-side hostname and URL parameter detection
  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const urlEmpId = searchParams.get("employeeId");
      if (urlEmpId) {
        setEmployeeId(urlEmpId);
      }

      // If forcedRole was passed as a prop from server component, respect it
      if (forcedRole) {
        setRole(forcedRole);
        setIsLockedToDomain(true);
        return;
      }

      // Detect portal role from hostname or search params
      const detected = detectPortalRole(window.location.hostname, searchParams);
      if (detected) {
        setRole(detected);
        const host = window.location.hostname.toLowerCase();
        // If visiting on a dedicated subdomain (deliveryagent.* or serviceexecuter.*), lock role
        if (host.includes("deliveryagent") || host.includes("serviceexecuter")) {
          setIsLockedToDomain(true);
        }
      }
    }
  }, [forcedRole]);

  const portalConfig = getPortalConfig(role);

  async function handleLoginSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!employeeId.trim() || !password.trim()) {
      setErrorMessage("Please enter both your Employee/Operator ID and password.");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    try {
      const result = await loginEmployee({ employeeId: employeeId.trim(), password, role });

      // If account requires one-time temporary password update
      if (result.mustChangePassword) {
        setPendingSession(result);
        setIsChangingPassword(true);
        setStatus("idle");
        setErrorMessage(null);
        return;
      }

      setSessionCookies(result.token, result.role);
      setStatus("success");

      const destination =
        result.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard";
      router.push(destination);
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Authentication failed. Please verify credentials."
      );
    }
  }

  async function handlePasswordUpdateSubmit(event: FormEvent<HTMLFormElement>) {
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
    if (newPassword === password) {
      setStatus("error");
      setErrorMessage("New password must be different from your temporary password.");
      return;
    }

    setStatus("loading");
    setErrorMessage(null);

    try {
      const updated = await updateInitialPassword({
        employeeId: employeeId.trim(),
        currentPassword: password,
        newPassword,
        role,
      });

      setSessionCookies(updated.token, updated.role);
      setStatus("success");

      setTimeout(() => {
        const destination =
          updated.role === "delivery-agent" ? "/delivery/dashboard" : "/executor/dashboard";
        router.push(destination);
      }, 700);
    } catch (error) {
      setStatus("error");
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to update password. Please try again."
      );
    }
  }

  const isDelivery = role === "delivery-agent";

  return (
    <div className="mx-auto w-full max-w-6xl py-4 sm:py-8">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left Visual Column: Dynamic Branding based on Portal Role */}
        <div className="space-y-6 lg:col-span-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 shadow-xs">
            <Sparkles className={cn("h-3.5 w-3.5", isDelivery ? "text-emerald-600" : "text-blue-600")} />
            <span>{portalConfig.badgeLabel}</span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl leading-[1.15]">
              {isDelivery ? (
                <>
                  Delivery Fleet <span className="underline decoration-emerald-400 underline-offset-8">Console</span>
                </>
              ) : (
                <>
                  Service Specialist <span className="underline decoration-blue-500 underline-offset-8">Console</span>
                </>
              )}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
              {portalConfig.tagline} Access real-time operational assignments, tasks, and verified earnings.
            </p>
          </div>

          {/* Value Highlights */}
          <div className="space-y-3 pt-2">
            {portalConfig.highlights.map((item, index) => (
              <div
                key={index}
                className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white/90 p-3.5 shadow-xs transition-transform hover:-translate-y-0.5"
              >
                <div
                  className={cn(
                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-xs",
                    isDelivery ? "bg-slate-900" : "bg-slate-900"
                  )}
                >
                  {isDelivery ? (
                    index === 0 ? (
                      <Truck className="h-5 w-5 text-emerald-400" />
                    ) : index === 1 ? (
                      <MapPin className="h-5 w-5 text-emerald-400" />
                    ) : (
                      <ShieldCheck className="h-5 w-5 text-emerald-400" />
                    )
                  ) : index === 0 ? (
                    <Wrench className="h-5 w-5 text-blue-400" />
                  ) : index === 1 ? (
                    <Clock className="h-5 w-5 text-blue-400" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-blue-400" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Cross-Portal Switcher Link (for users who landed on the other portal) */}
          <div className="pt-2">
            <a
              href={portalConfig.alternatePortal.url}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
            >
              <span>{portalConfig.alternatePortal.description}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Right Auth Card Form */}
        <div className="lg:col-span-7">
          <Card className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-10">
            <div className="mb-6 space-y-1">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.2em] text-slate-800">
                {isChangingPassword ? (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                    First-Time Setup
                  </>
                ) : (
                  <>
                    {isDelivery ? (
                      <Truck className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Wrench className="h-3.5 w-3.5 text-blue-600" />
                    )}
                    <span>{portalConfig.portalName}</span>
                  </>
                )}
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {isChangingPassword
                  ? "Create Permanent Password"
                  : isDelivery
                  ? "Sign In to Delivery Fleet"
                  : "Sign In as Service Specialist"}
              </h2>
              <p className="text-xs text-slate-500 sm:text-sm">
                {isChangingPassword
                  ? "Your temporary password was verified. Please set a secure permanent password to continue."
                  : `Enter your assigned ${portalConfig.identifierLabel.toLowerCase()} and password to access your dashboard.`}
              </p>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-xs font-medium text-rose-900 sm:text-sm">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="leading-relaxed">{errorMessage}</span>
              </div>
            )}

            {/* Success Notification */}
            {status === "success" && (
              <div className="mb-6 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs font-semibold text-emerald-900 sm:text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Authentication confirmed. Redirecting to workspace...</span>
              </div>
            )}

            {/* VIEW 1: REGULAR LOGIN FORM */}
            {!isChangingPassword ? (
              <form onSubmit={handleLoginSubmit} className="space-y-5">
                {/* Role Indicator / Switcher */}
                {isLockedToDomain ? (
                  <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-xl text-white",
                          isDelivery ? "bg-emerald-600" : "bg-blue-600"
                        )}
                      >
                        {isDelivery ? <Truck className="h-4 w-4" /> : <Wrench className="h-4 w-4" />}
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Active Console
                        </p>
                        <p className="text-xs font-bold text-slate-900">
                          {isDelivery ? "Delivery Fleet Agent" : "Service Executer Specialist"}
                        </p>
                      </div>
                    </div>

                    <a
                      href={portalConfig.alternatePortal.url}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1"
                      title={portalConfig.alternatePortal.description}
                    >
                      <span>Switch Portal</span>
                      <ArrowRight className="h-3 w-3" />
                    </a>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Select Operating Role
                    </label>
                    <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-slate-200 bg-slate-100/80 p-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setRole("delivery-agent");
                          setErrorMessage(null);
                        }}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-xs font-bold transition-all duration-200",
                          role === "delivery-agent"
                            ? "bg-slate-900 text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                        )}
                      >
                        <Truck
                          className={cn(
                            "h-4 w-4",
                            role === "delivery-agent" ? "text-emerald-400" : "text-slate-500"
                          )}
                        />
                        <span>Delivery Agent</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRole("service-executor");
                          setErrorMessage(null);
                        }}
                        className={cn(
                          "flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-xs font-bold transition-all duration-200",
                          role === "service-executor"
                            ? "bg-slate-900 text-white shadow-sm"
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                        )}
                      >
                        <Wrench
                          className={cn(
                            "h-4 w-4",
                            role === "service-executor" ? "text-blue-400" : "text-slate-500"
                          )}
                        />
                        <span>Service Executor</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Employee ID / Email */}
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
                      value={employeeId}
                      onChange={(e) => setEmployeeId(e.target.value)}
                      placeholder={portalConfig.identifierPlaceholder}
                      autoComplete="username"
                      required
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-medium"
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                      Password
                    </label>
                    <span className="text-[11px] text-slate-500">Supports temporary password</span>
                  </div>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Lock className="h-4 w-4" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter assigned password"
                      autoComplete="current-password"
                      required
                      className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-slate-700 transition-colors"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Sign In CTA */}
                <Button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full py-4 text-sm font-bold bg-slate-900 hover:bg-black text-white shadow-lg shadow-slate-900/10 rounded-2xl transition-all duration-200"
                >
                  {status === "loading" ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>Verifying Credentials...</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <span>
                        {isDelivery ? "Sign In to Delivery Fleet" : "Sign In as Service Specialist"}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </form>
            ) : (
              /* VIEW 2: FIRST-TIME PERMANENT PASSWORD UPDATE FORM */
              <form onSubmit={handlePasswordUpdateSubmit} className="space-y-5">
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
                        value={employeeId}
                        disabled
                        className="w-full rounded-2xl border border-slate-200 bg-slate-100 py-3.5 pl-11 pr-4 text-sm font-mono text-slate-700 cursor-not-allowed"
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
                        minLength={6}
                        required
                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-slate-700 transition-colors"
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
                        placeholder="Repeat new permanent password"
                        minLength={6}
                        required
                        className="w-full rounded-2xl border border-slate-300 bg-slate-50 py-3.5 pl-11 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-all duration-200 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400 hover:text-slate-700 transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Button
                    type="submit"
                    disabled={status === "loading"}
                    className={cn(
                      "w-full py-4 text-sm font-bold text-white shadow-lg rounded-2xl transition-all duration-200",
                      isDelivery
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-900/10"
                        : "bg-blue-600 hover:bg-blue-700 shadow-blue-900/10"
                    )}
                  >
                    {status === "loading" ? (
                      <span className="flex items-center justify-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-white" />
                        <span>Updating Password...</span>
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <KeyRound className="h-4 w-4" />
                        <span>Save Permanent Password & Enter Dashboard</span>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    )}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingPassword(false);
                      setStatus("idle");
                      setErrorMessage(null);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 py-2 transition-colors"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </form>
            )}

            {/* Quick Links Divider */}
            <div className="mt-8 border-t border-slate-200 pt-6">
              <div className="flex flex-col gap-3 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span>Need an account? </span>
                  <Link
                    href={portalConfig.applyLink}
                    className="font-bold text-slate-900 underline underline-offset-4 hover:text-black"
                  >
                    {portalConfig.applyLabel}
                  </Link>
                </div>
                <div>
                  <Link
                    href={portalConfig.trackLink}
                    className="font-semibold text-slate-600 hover:text-slate-900"
                  >
                    {portalConfig.trackLabel}
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
