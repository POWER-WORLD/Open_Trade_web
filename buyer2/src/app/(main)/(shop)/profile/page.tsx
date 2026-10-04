"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SkeletonBlock, UserProfileSkeleton } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import type { BuyerActivitySummary, BuyerProfile } from "@/types/account";

const EMPTY_ACTIVITY: BuyerActivitySummary = {
  cart_items: 0,
  wishlist_items: 0,
  total_orders: 0,
  total_bookings: 0,
  total_addresses: 0,
};

function ProfilePageContent() {
  const searchParams = useSearchParams();
  const [profile, setProfile] = useState<BuyerProfile | null>(null);
  const [activity, setActivity] = useState<BuyerActivitySummary>(EMPTY_ACTIVITY);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setError("");

      try {
        const [profileResult, ordersResult, wishlistResult, cartResult, bookingsResult, addressesResult] =
          await Promise.allSettled([
            buyerApi.getProfile(),
            buyerApi.getOrders(),
            buyerApi.getWishlist(),
            buyerApi.getCart(),
            buyerApi.getBookings(),
            buyerApi.getAddresses(),
          ]);

        if (profileResult.status === "rejected") {
          throw profileResult.reason;
        }

        const profilePayload = (profileResult.value?.data?.profile ?? null) as BuyerProfile | null;

        const nextActivity: BuyerActivitySummary = {
          cart_items:
            profilePayload?.activity_summary?.cart_items ??
            (cartResult.status === "fulfilled" ? Number(cartResult.value?.data?.total_items ?? 0) : 0),
          wishlist_items:
            profilePayload?.activity_summary?.wishlist_items ??
            (wishlistResult.status === "fulfilled" ? Number(wishlistResult.value?.data?.total_items ?? 0) : 0),
          total_orders:
            profilePayload?.activity_summary?.total_orders ??
            (ordersResult.status === "fulfilled" ? Number(ordersResult.value?.data?.total_items ?? 0) : 0),
          total_bookings:
            profilePayload?.activity_summary?.total_bookings ??
            (bookingsResult.status === "fulfilled"
              ? Number(bookingsResult.value?.data?.bookings?.length ?? bookingsResult.value?.data?.total_items ?? 0)
              : 0),
          total_addresses:
            profilePayload?.activity_summary?.total_addresses ??
            (addressesResult.status === "fulfilled"
              ? Number(addressesResult.value?.data?.addresses?.length ?? 0)
              : 0),
        };

        if (isMounted) {
          setProfile(profilePayload);
          setActivity(nextActivity);
        }
      } catch (requestError) {
        if (isMounted) {
          const message = requestError instanceof Error ? requestError.message : "Unable to load buyer profile.";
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
        subtitle="Manage your personal information, contact credentials, preferences, and account settings."
      >
        <ResponseAlert
          message={searchParams?.get("updated") === "1" ? "Profile updated successfully." : ""}
          variant="success"
          className="mb-4"
        />
        <ResponseAlert message={error} variant="error" className="mb-4" />

        {!profile && !isLoading ? (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm sm:p-6">
            Profile information is unavailable.
          </article>
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              {/* Profile Header Banner Card */}
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                  <div className="flex items-center gap-4">
                    {isLoading ? (
                      <SkeletonBlock rounded="full" className="h-20 w-20 shrink-0" />
                    ) : profile?.buyer_profile_image ? (
                      <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-primary shadow-sm bg-slate-100 flex-shrink-0">
                        <img
                          src={profile.buyer_profile_image}
                          alt={profile.buyer_full_name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-2xl font-bold text-white flex-shrink-0 shadow-md">
                        {getInitials(profile?.buyer_full_name ?? "")}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
                          Buyer Account
                        </span>
                        {profile?.buyer_account_status && (
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide border ${
                              profile.buyer_account_status === "active"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            }`}
                          >
                            {profile.buyer_account_status}
                          </span>
                        )}
                        {profile?.buyer_loyalty_tier && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-200 capitalize">
                            <i className="fa-solid fa-crown text-[10px] text-amber-600" />
                            {profile.buyer_loyalty_tier} Tier
                          </span>
                        )}
                      </div>
                      {isLoading ? (
                        <div className="mt-2 space-y-2">
                          <SkeletonBlock rounded="lg" className="h-7 w-48" />
                          <SkeletonBlock rounded="md" className="h-4 w-36" />
                        </div>
                      ) : (
                        <>
                          <h2 className="mt-1 text-2xl font-bold text-slate-900">{profile?.buyer_full_name}</h2>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                            <span className="flex items-center gap-1.5">
                              <i className="fa-regular fa-envelope text-slate-400" />
                              {profile?.buyer_email}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <i className="fa-solid fa-phone text-slate-400" />
                              {profile?.buyer_phone_number}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/settings"
                      className={`inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 ${
                        isLoading ? "pointer-events-none opacity-50" : ""
                      }`}
                    >
                      <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                      Edit Profile
                    </Link>
                  </div>
                </div>

                {/* Canonical Buyer Identity & Attributes Grid */}
                <dl className="mt-5 grid gap-3 sm:grid-cols-2">
                  <ProfileField label="Full Name" value={profile?.buyer_full_name ?? ""} isLoading={isLoading} />
                  <ProfileField
                    label="Email Address"
                    value={profile?.buyer_email ?? ""}
                    badge={
                      profile?.buyer_email_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <i className="fa-solid fa-circle-check text-[11px]" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <i className="fa-solid fa-circle-exclamation text-[11px]" /> Unverified
                        </span>
                      )
                    }
                    isLoading={isLoading}
                  />
                  <ProfileField
                    label="Phone Number"
                    value={profile?.buyer_phone_number ?? ""}
                    badge={
                      profile?.buyer_phone_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <i className="fa-solid fa-circle-check text-[11px]" /> Verified
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <i className="fa-solid fa-circle-exclamation text-[11px]" /> Unverified
                        </span>
                      )
                    }
                    isLoading={isLoading}
                  />
                  <ProfileField label="Buyer ID" value={profile?.buyer_id ?? ""} isLoading={isLoading} />
                  <ProfileField label="User ID" value={profile?.user_id ?? ""} isLoading={isLoading} />
                  <ProfileField
                    label="Account Status"
                    value={profile?.buyer_account_status ?? "Active"}
                    isLoading={isLoading}
                  />
                  <ProfileField
                    label="Member Since"
                    value={profile ? formatDate(profile.buyer_created_at) : ""}
                    isLoading={isLoading}
                  />
                  <ProfileField
                    label="Last Updated"
                    value={profile ? formatDate(profile.buyer_updated_at) : ""}
                    isLoading={isLoading}
                  />
                </dl>
              </article>

              {/* Preferences & Settings Overview */}
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Preferences & Customization</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Configured display theme, locale, and notification channels.
                    </p>
                  </div>
                  <Link
                    href="/settings#preferences"
                    className="text-xs font-bold text-primary hover:text-primary-dark transition"
                  >
                    Change in Settings &rarr;
                  </Link>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Interface Theme</p>
                    <p className="mt-1 text-sm font-bold text-slate-800 capitalize">
                      {profile?.preferences?.theme ?? "System Default"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Language</p>
                    <p className="mt-1 text-sm font-bold text-slate-800 uppercase">
                      {profile?.preferences?.language ?? "EN"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Notifications</p>
                    <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <span
                        className={
                          profile?.preferences?.notifications?.email !== false
                            ? "text-emerald-700"
                            : "text-slate-400 line-through"
                        }
                      >
                        Email
                      </span>
                      &bull;
                      <span
                        className={
                          profile?.preferences?.notifications?.push !== false
                            ? "text-emerald-700"
                            : "text-slate-400 line-through"
                        }
                      >
                        Push
                      </span>
                      &bull;
                      <span
                        className={
                          profile?.preferences?.notifications?.sms
                            ? "text-emerald-700"
                            : "text-slate-400 line-through"
                        }
                      >
                        SMS
                      </span>
                    </div>
                  </div>
                </div>
              </article>

              {/* Quick Navigation Cards */}
              <div className="grid gap-3 sm:grid-cols-3">
                <Link
                  href="/addresses"
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <i className="fa-solid fa-location-dot text-lg" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Delivery Addresses</h4>
                    <p className="text-xs text-slate-500">{activity.total_addresses} saved addresses</p>
                  </div>
                </Link>

                <Link
                  href="/orders"
                  className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <i className="fa-solid fa-box-open text-lg" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Order History</h4>
                    <p className="text-xs text-slate-500">{activity.total_orders} orders placed</p>
                  </div>
                </Link>

                <Link
                  href="/settings#danger-zone"
                  className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50/50 p-4 shadow-sm transition hover:border-rose-300 hover:bg-rose-50"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                    <i className="fa-solid fa-shield-halved text-lg" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-rose-900">Account Security</h4>
                    <p className="text-xs text-rose-600">Password & Account Deletion</p>
                  </div>
                </Link>
              </div>
            </div>

            {/* Sidebar Stats & Overview */}
            <aside className="space-y-4">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Account Health</h3>
                <div className="mt-4 grid gap-3">
                  <StatCard
                    label="Account Age"
                    value={profile ? `${getAccountAge(profile.buyer_created_at)} days` : ""}
                    icon="fa-regular fa-calendar"
                    isLoading={isLoading}
                  />
                  <StatCard
                    label="Profile Completion"
                    value={profile ? `${getCompletionScore(profile)}%` : ""}
                    icon="fa-solid fa-chart-pie"
                    isLoading={isLoading}
                  />
                  {profile?.buyer_loyalty_points !== undefined && (
                    <StatCard
                      label="Loyalty Points"
                      value={String(profile.buyer_loyalty_points)}
                      icon="fa-solid fa-award"
                      isLoading={isLoading}
                    />
                  )}
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Live Activity</h3>
                  <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>

                {isLoading ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    {[1, 2, 3, 4].map((i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                      >
                        <SkeletonBlock rounded="md" className="h-4 w-24" />
                        <SkeletonBlock rounded="md" className="h-4 w-6" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <ul className="mt-3 space-y-2 text-sm text-slate-700">
                    <li className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                      <span className="flex items-center gap-2">
                        <i className="fa-solid fa-cart-shopping text-slate-400" />
                        <span>Active Cart Items</span>
                      </span>
                      <span className="font-bold text-slate-900">{activity.cart_items}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                      <span className="flex items-center gap-2">
                        <i className="fa-regular fa-heart text-slate-400" />
                        <span>Watchlist Items</span>
                      </span>
                      <span className="font-bold text-slate-900">{activity.wishlist_items}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                      <span className="flex items-center gap-2">
                        <i className="fa-solid fa-box-open text-slate-400" />
                        <span>Completed Orders</span>
                      </span>
                      <span className="font-bold text-slate-900">{activity.total_orders}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                      <span className="flex items-center gap-2">
                        <i className="fa-solid fa-calendar-check text-slate-400" />
                        <span>Service Bookings</span>
                      </span>
                      <span className="font-bold text-slate-900">{activity.total_bookings ?? 0}</span>
                    </li>
                    <li className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5">
                      <span className="flex items-center gap-2">
                        <i className="fa-solid fa-location-dot text-slate-400" />
                        <span>Saved Addresses</span>
                      </span>
                      <span className="font-bold text-slate-900">{activity.total_addresses ?? 0}</span>
                    </li>
                  </ul>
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
  badge?: React.ReactNode;
  isLoading?: boolean;
};

function ProfileField({ label, value, badge, isLoading = false }: ProfileFieldProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        <dd className="mt-1">
          <SkeletonBlock rounded="md" className="h-5 w-2/3" />
        </dd>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <div className="flex items-center justify-between">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
        {badge}
      </div>
      <dd className="mt-1 text-sm font-semibold text-slate-900 break-all">{value || "-"}</dd>
    </div>
  );
}

type StatCardProps = {
  label: string;
  value: string;
  icon?: string;
  isLoading?: boolean;
};

function StatCard({ label, value, icon, isLoading = false }: StatCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
        <p className="text-xs text-slate-500">{label}</p>
        <div className="mt-1">
          <SkeletonBlock rounded="md" className="h-7 w-16" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-xl font-bold text-slate-900">{value}</p>
      </div>
      {icon && (
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-600 shadow-2xs">
          <i className={icon} />
        </div>
      )}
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

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell
          title="My Profile"
          subtitle="Manage your personal information, contact credentials, preferences, and account settings."
        >
          <UserProfileSkeleton />
        </AccountPageShell>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}

