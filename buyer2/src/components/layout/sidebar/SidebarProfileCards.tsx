"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useState, type ReactNode } from "react";

import { AppIcon } from "@/components/ui/AppIcon";
import { shouldUnoptimizeImage } from "@/utils/imageSource";

export const DEFAULT_SIDEBAR_LOGO_FALLBACK =
  "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=240&q=80";

export function SidebarInfoCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      {title ? (
        <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">
          {title}
        </h4>
      ) : null}
      <div className={title ? "mt-2.5" : ""}>{children}</div>
    </section>
  );
}

export const SidebarIdentityCard = memo(function SidebarIdentityCard({
  name,
  subtitle,
  logoSrc,
}: {
  name: string;
  subtitle?: string;
  logoSrc: string;
}) {
  return (
    <SidebarInfoCard>
      <div className="flex items-start gap-2.5">
        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
          <Image
            src={logoSrc}
            alt={name}
            fill
            className="object-cover"
            sizes="48px"
            unoptimized={shouldUnoptimizeImage(logoSrc)}
          />
        </div>
        <div className="min-w-0">
          <h3 className="truncate text-xs font-semibold text-slate-900">{name}</h3>
          {subtitle ? (
            <p className="line-clamp-1 text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
      </div>
    </SidebarInfoCard>
  );
});

export const SidebarPoliciesCard = memo(function SidebarPoliciesCard({
  policies,
}: {
  policies: Array<{ label: string; value?: string }>;
}) {
  const [showPolicies, setShowPolicies] = useState(false);
  const visiblePolicies = policies.filter((item) => Boolean(item.value));

  if (visiblePolicies.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      <button
        type="button"
        aria-expanded={showPolicies}
        onClick={() => setShowPolicies((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-lg text-xs font-bold uppercase tracking-wide text-slate-500 transition-colors hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer"
      >
        <span>Policies</span>
        <AppIcon
          name={`fa-solid fa-chevron-${showPolicies ? "up" : "down"} text-slate-400`}
          aria-hidden="true"
        />
      </button>
      {showPolicies ? (
        <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
          {visiblePolicies.map((item) => (
            <li key={item.label}>
              <span className="font-medium text-slate-800">{item.label}:</span>{" "}
              {item.value}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
});

export const SidebarSocialLinksCard = memo(function SidebarSocialLinksCard({
  links,
}: {
  links: Array<{ key: string; icon: string; href?: string; label: string }>;
}) {
  const validLinks = links.filter((item): item is { key: string; icon: string; href: string; label: string } =>
    Boolean(item.href),
  );

  if (validLinks.length === 0) {
    return null;
  }

  return (
    <SidebarInfoCard title="Social Links">
      <div className="flex flex-wrap gap-1.5">
        {validLinks.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:bg-amber-50 hover:border-amber-200 hover:text-amber-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <AppIcon name={item.icon} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        ))}
      </div>
    </SidebarInfoCard>
  );
});

export const SidebarPartnerExpertiseCard = memo(function SidebarPartnerExpertiseCard({
  title,
  name,
  avatarSrc,
  summary,
}: {
  title: string;
  name: string;
  avatarSrc?: string;
  summary: string;
}) {
  const hasValidAvatar = Boolean(avatarSrc && avatarSrc !== DEFAULT_SIDEBAR_LOGO_FALLBACK);

  return (
    <SidebarInfoCard title={title}>
      <div className="flex items-start gap-2.5">
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
          {hasValidAvatar && avatarSrc ? (
            <Image
              src={avatarSrc}
              alt={name}
              fill
              className="object-cover"
              sizes="40px"
              unoptimized={shouldUnoptimizeImage(avatarSrc)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-slate-800 text-[11px] font-bold text-white">
              {name.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="text-xs text-slate-600">
          <p className="text-[11px] font-medium text-slate-800">{name}</p>
          <p>{summary}</p>
        </div>
      </div>
    </SidebarInfoCard>
  );
});
