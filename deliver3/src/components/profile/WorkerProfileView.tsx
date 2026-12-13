"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  ShieldCheck,
  Star,
  Truck,
  Wrench,
} from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { useDeliverySession } from "@/hooks/useDeliverySession";
import { useServiceExecutorSession } from "@/hooks/useServiceExecutorSession";
import { fetchWorkerProfile, updateWorkerAvailability, type WorkerProfileRecord } from "@/services/profile";
import { useAuthStore } from "@/store/authStore";
import type { ApplicationRole } from "@/types/application";

function toStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

interface WorkerProfileViewProps {
  role: ApplicationRole;
}

export function WorkerProfileView({ role }: WorkerProfileViewProps) {
  const deliverySession = useDeliverySession();
  const executorSession = useServiceExecutorSession();
  const activeSession = role === "delivery-agent" ? deliverySession : executorSession;
  const setSession = useAuthStore((state) => state.setSession);
  const currentProfile = useAuthStore((state) => state.profile);

  const [profile, setProfile] = useState<WorkerProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadProfile = useCallback(
    async (signal?: AbortSignal) => {
      if (!activeSession.ready || !activeSession.token) {
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const record = await fetchWorkerProfile(role, activeSession.token, { signal });
        setProfile(record);

        if (currentProfile) {
          setSession({
            token: activeSession.token,
            mustChangePassword: Boolean(currentProfile.mustChangePassword),
            passwordResetRequired: Boolean(currentProfile.passwordResetRequired),
            tokenScope: currentProfile.tokenScope ?? "full_access",
            profile: {
              ...currentProfile,
              id: record.employee_id,
              employeeId: record.employee_id,
              name: record.full_name,
              email: record.email,
              phone: record.phone,
              shop_id: record.shop_id,
              shop_name: record.shop_name,
            },
          });
        }
      } catch (err) {
        if ((err as Error)?.name === "AbortError") {
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load worker profile.");
      } finally {
        setLoading(false);
      }
    },
    [activeSession.ready, activeSession.token, currentProfile, role, setSession]
  );

  useEffect(() => {
    if (!activeSession.ready || !activeSession.token) {
      return;
    }

    const controller = new AbortController();
    fetchWorkerProfile(role, activeSession.token, { signal: controller.signal }).then(
      (record) => {
        if (controller.signal.aborted) {
          return;
        }
        setProfile(record);
        setError(null);
        setLoading(false);
      },
      (err) => {
        if (controller.signal.aborted || (err as Error)?.name === "AbortError") {
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to load worker profile.");
        setLoading(false);
      }
    );
    return () => controller.abort();
  }, [activeSession.ready, activeSession.token, role]);

  async function handleToggleAvailability() {
    if (!profile || !activeSession.token) {
      return;
    }

    setUpdatingAvailability(true);
    setError(null);
    setFeedback(null);

    try {
      const nextAvailability = !profile.is_available;
      const updated = await updateWorkerAvailability(role, activeSession.token, nextAvailability);
      setProfile(updated);
      setFeedback(
        updated.is_available
          ? "Availability switched to Online. You are visible for live dispatch."
          : "Availability switched to Offline. New assignments are paused."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update availability status.");
    } finally {
      setUpdatingAvailability(false);
    }
  }

  const isDelivery = role === "delivery-agent";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SectionHeader
          title="Profile & Availability"
          description={
            isDelivery
              ? "Live fleet identity, assigned merchant shop, and dispatch availability."
              : "Live specialist identity, assigned merchant shop, and live booking availability."
          }
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadProfile()}
          disabled={loading || !activeSession.ready}
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          <span>Refresh Profile</span>
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <div className="flex-1">
            <p className="font-semibold">Unable to sync profile</p>
            <p className="mt-0.5 text-xs text-rose-800">{error}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void loadProfile()}>
            Retry
          </Button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {loading && !profile ? (
        <Card className="flex items-center gap-3 p-6 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-amber-500" />
          <span>Loading live worker profile...</span>
        </Card>
      ) : !profile ? (
        <EmptyState
          title="Profile unavailable"
          description="Your worker profile could not be loaded yet. Retry syncing from the server."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="space-y-5 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">
                  {isDelivery ? "Delivery Agent" : "Service Executor"}
                </p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{profile.full_name}</h2>
                <p className="mt-1 font-mono text-xs font-semibold text-amber-700">
                  Worker ID: {profile.employee_id}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={profile.status === "active" ? "success" : "warning"}>
                  <ShieldCheck className="h-3 w-3" />
                  <span>{profile.status}</span>
                </Badge>
                <Badge tone={profile.is_available ? "success" : "warning"}>
                  <span>{profile.is_available ? "Available for Dispatch" : "Unavailable"}</span>
                </Badge>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Mail className="h-3.5 w-3.5 text-amber-600" />
                  <span>Email Address</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">{profile.email}</p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Phone className="h-3.5 w-3.5 text-amber-600" />
                  <span>Phone Number</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {profile.phone || "Not provided"}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Building2 className="h-3.5 w-3.5 text-amber-600" />
                  <span>Assigned Merchant Shop</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {profile.shop_name || "Unassigned"}
                </p>
                {profile.shop_id && (
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                    Shop ID: {profile.shop_id}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-amber-600" />
                  <span>Operating Location</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {[profile.city, profile.state].filter(Boolean).join(", ") || "Not specified"}
                </p>
              </div>
            </div>

            {isDelivery ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Truck className="h-3.5 w-3.5 text-amber-600" />
                  <span>Fleet Vehicle Details</span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <span className="text-xs text-slate-500">Vehicle Type</span>
                    <p className="font-semibold text-slate-900">
                      {profile.vehicle_type || "Not specified"}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Registration Number</span>
                    <p className="font-mono font-semibold text-slate-900">
                      {profile.vehicle_number || "Not specified"}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Wrench className="h-3.5 w-3.5 text-amber-600" />
                  <span>Specialties & Experience</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-sm">
                  <div>
                    <span className="text-xs text-slate-500">Service Categories</span>
                    <p className="font-semibold text-slate-900">
                      {(() => {
                        const categoriesList = toStringList(profile.categories);
                        return categoriesList.length ? categoriesList.join(", ") : "General Services";
                      })()}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Experience</span>
                    <p className="font-semibold text-slate-900">
                      {profile.experience_years !== null && profile.experience_years !== undefined
                        ? `${profile.experience_years} years`
                        : "Not specified"}
                    </p>
                  </div>
                </div>
                {(() => {
                  const skillsList = toStringList(profile.skills);
                  if (!skillsList.length) {
                    return null;
                  }
                  return (
                    <div>
                      <span className="text-xs text-slate-500">Verified Skills</span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {skillsList.map((skill) => (
                          <Badge key={skill} tone="info">
                            {skill}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}
          </Card>

          <div className="space-y-6">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Live Availability</h3>
                <Badge tone={profile.is_available ? "success" : "warning"}>
                  {profile.is_available ? "Online" : "Offline"}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                Toggle your operational availability. Offline workers are excluded from immediate merchant dispatch.
              </p>
              <Button
                type="button"
                variant={profile.is_available ? "outline" : "primary"}
                className="w-full"
                onClick={() => void handleToggleAvailability()}
                disabled={updatingAvailability}
              >
                {updatingAvailability ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <BadgeCheck className="h-4 w-4" />
                )}
                <span>
                  {updatingAvailability
                    ? "Updating availability..."
                    : profile.is_available
                      ? "Go Offline"
                      : "Go Online"}
                </span>
              </Button>
            </Card>

            <Card className="space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Operational Metrics</h3>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                <span className="text-xs text-slate-600">Completed Tasks</span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  {profile.completed_tasks}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  Rating
                </span>
                <span className="font-mono text-sm font-bold text-slate-900">
                  {profile.rating !== null && profile.rating !== undefined
                    ? `${profile.rating.toFixed(1)} / 5.0`
                    : "No ratings yet"}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                  <CalendarClock className="h-3.5 w-3.5 text-slate-500" />
                  Activated
                </span>
                <span className="text-xs font-semibold text-slate-800">
                  {profile.account_activated_at
                    ? new Date(profile.account_activated_at).toLocaleDateString()
                    : "Pending"}
                </span>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
