"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import type { BuyerActivitySummary, BuyerProfile } from "@/types/account";

const EMPTY_ACTIVITY: BuyerActivitySummary = {
  cart_items: 0,
  wishlist_items: 0,
  total_orders: 0,
};

export default function ProfilePage() {
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<BuyerProfile | null>(null);
  const [activity, setActivity] = useState<BuyerActivitySummary>(EMPTY_ACTIVITY);
  const [activityAvailable, setActivityAvailable] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setError("");

      try {
        const [profileResult, ordersResult, wishlistResult, cartResult] = await Promise.allSettled([
          buyerApi.getProfile(),
          buyerApi.getOrders(),
          buyerApi.getWishlist(),
          buyerApi.getCart(),
        ]);

        if (profileResult.status === "rejected") {
          throw profileResult.reason;
        }

        const profilePayload = (profileResult.value?.data?.profile ?? null) as BuyerProfile | null;

        const nextActivity: BuyerActivitySummary = {
          cart_items:
            cartResult.status === "fulfilled" ? Number(cartResult.value?.data?.total_items ?? 0) : 0,
          wishlist_items:
            wishlistResult.status === "fulfilled"
              ? Number(wishlistResult.value?.data?.total_items ?? 0)
              : 0,
          total_orders:
            ordersResult.status === "fulfilled" ? Number(ordersResult.value?.data?.total_items ?? 0) : 0,
        };

        const hasActivityData =
          ordersResult.status === "fulfilled" ||
          wishlistResult.status === "fulfilled" ||
          cartResult.status === "fulfilled";

        if (isMounted) {
          setProfile(profilePayload);
          setActivity(nextActivity);
          setActivityAvailable(hasActivityData);
        }
      } catch (requestError) {
        if (isMounted) {
          const message = requestError instanceof Error ? requestError.message : "Unable to load profile.";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <RequireAuth>
      <AccountPageShell
        title="My Profile"
        subtitle="View your account information, identifiers, verification status, and marketplace activity in one place."
      >
        <ResponseAlert
          message={searchParams?.get("updated") === "1" ? "Profile updated successfully." : ""}
          variant="success"
          className="mb-4"
        />
        <ResponseAlert message={error} variant="error" className="mb-4" />

        {(!profile && !isLoading) ? (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm sm:p-6">
            Profile information is unavailable.
          </article>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-center gap-4">
                  {isLoading ? (
                    <SkeletonBlock rounded="full" className="h-16 w-16 shrink-0" />
                  ) : profile?.buyer_profile_image ? (
                    <div className="relative h-16 w-16 overflow-hidden rounded-full border-2 border-primary shadow-sm bg-slate-100 flex-shrink-0">
                      <img
                        src={profile.buyer_profile_image}
                        alt={profile.buyer_full_name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white flex-shrink-0">
                      {getInitials(profile?.buyer_full_name ?? "")}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Buyer Profile</p>
                    {isLoading ? (
                      <div className="mt-2 space-y-2">
                        <SkeletonBlock rounded="lg" className="h-6 w-48" />
                        <SkeletonBlock rounded="md" className="h-4 w-36" />
                      </div>
                    ) : (
                      <>
                        <h2 className="mt-1 text-2xl font-bold text-slate-900">{profile?.buyer_full_name}</h2>
                        <p className="mt-1 text-sm text-slate-600">{profile?.buyer_email}</p>
                      </>
                    )}
                  </div>
                </div>

                <Link
                  href="/settings"
                  className={`inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 ${isLoading ? "pointer-events-none opacity-50" : ""}`}
                >
                  <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                  Edit in settings
                </Link>
              </div>

              <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                <ProfileField label="Full Name" value={profile?.buyer_full_name ?? ""} isLoading={isLoading} />
                <ProfileField label="Email" value={profile?.buyer_email ?? ""} isLoading={isLoading} />
                <ProfileField label="Phone" value={profile?.buyer_phone_number ?? ""} isLoading={isLoading} />
                <ProfileField label="User ID" value={profile?.user_id ?? ""} isLoading={isLoading} />
                <ProfileField label="Buyer ID" value={profile?.buyer_id ?? ""} isLoading={isLoading} />
                <ProfileField label="Email Verified" value={profile?.buyer_email_verified ? "Yes" : "No"} isLoading={isLoading} />
                <ProfileField label="Phone Verified" value={profile?.buyer_phone_verified ? "Yes" : "No"} isLoading={isLoading} />
                <ProfileField label="Created On" value={profile ? formatDate(profile.buyer_created_at) : ""} isLoading={isLoading} />
                <ProfileField label="Last Updated" value={profile ? formatDate(profile.buyer_updated_at) : ""} isLoading={isLoading} />
              </dl>
            </article>

            <aside className="space-y-4">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Basic Stats</h3>
                <div className="mt-4 grid gap-3">
                  <StatCard label="Account Age" value={profile ? `${getAccountAge(profile.buyer_created_at)} days` : ""} isLoading={isLoading} />
                  <StatCard label="Profile Completion" value={profile ? `${getCompletionScore(profile)}%` : ""} isLoading={isLoading} />
                  <StatCard label="Total Orders" value={String(activity.total_orders)} isLoading={isLoading} />
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Activity</h3>

                {isLoading ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {[1, 2, 3].map((i) => (
                      <li key={i} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                        <SkeletonBlock rounded="md" className="h-4 w-20" />
                        <SkeletonBlock rounded="md" className="h-4 w-6" />
                      </li>
                    ))}
                  </ul>
                ) : activityAvailable ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    <li className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <span>Cart Items</span>
                      <span className="font-semibold text-slate-900">{activity.cart_items}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <span>Watchlist Items</span>
                      <span className="font-semibold text-slate-900">{activity.wishlist_items}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                      <span>Completed Orders</span>
                      <span className="font-semibold text-slate-900">{activity.total_orders}</span>
                    </li>
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">Activity details unavailable.</p>
                )}
              </article>
            </aside>
          </div>
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}

type ProfileFieldProps = {
  label: string;
  value: string;
  isLoading?: boolean;
};

function ProfileField({ label, value, isLoading = false }: ProfileFieldProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-1"><SkeletonBlock rounded="md" className="h-5 w-2/3" /></dd>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 text-sm font-semibold text-slate-900 break-all">{value || "-"}</dd>
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: string;
  isLoading?: boolean;
};

function StatCard({ label, value, isLoading = false }: StatCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="mt-1"><SkeletonBlock rounded="md" className="h-7 w-16" /></div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "BU";
  }

  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

function formatDate(value: string): string {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

function getAccountAge(createdAt: string): number {
  const created = new Date(createdAt).getTime();

  if (Number.isNaN(created)) {
    return 0;
  }

  const diff = Date.now() - created;
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
}

function getCompletionScore(profile: BuyerProfile): number {
  const checks = [
    Boolean(profile.buyer_full_name.trim()),
    Boolean(profile.buyer_email.trim()),
    Boolean(profile.buyer_phone_number.trim()),
    profile.buyer_email_verified,
    profile.buyer_phone_verified,
  ];

  const completed = checks.filter(Boolean).length;
  return calculateScore(completed, checks.length);
}

function calculateScore(completed: number, total: number): number {
  if (total === 0) {
    return 0;
  }

  return Math.round((completed / total) * 100);
}
