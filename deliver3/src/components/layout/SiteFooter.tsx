"use client";

import { memo, useMemo } from "react";

import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { SOCIAL_LINKS } from "@/constants/brand";
import { ROUTES } from "@/constants/routes";
import type { OpsRole } from "@/types/auth";

export interface SiteFooterProps {
  role?: OpsRole | null;
}

interface SocialChannel {
  readonly name: string;
  readonly href: string;
  readonly ariaLabel: string;
  readonly icon: React.ReactNode;
}

function SocialIconFacebook() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.5v3h2.6v8h3.4z" />
    </svg>
  );
}

function SocialIconInstagram() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2zm0 2A3.8 3.8 0 0 0 4 7.8v8.4A3.8 3.8 0 0 0 7.8 20h8.4a3.8 3.8 0 0 0 3.8-3.8V7.8A3.8 3.8 0 0 0 16.2 4H7.8zm4.2 3.2A4.8 4.8 0 1 1 7.2 12 4.8 4.8 0 0 1 12 7.2zm0 2A2.8 2.8 0 1 0 14.8 12 2.8 2.8 0 0 0 12 9.2zm5.1-2.9a1.1 1.1 0 1 1-1.1 1.1 1.1 1.1 0 0 1 1.1-1.1z" />
    </svg>
  );
}

function SocialIconTwitterX() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.2 3H21l-6.1 7 7.2 11h-5.6l-4.4-6.7L6.3 21H3.5l6.5-7.5L3.1 3h5.7l4 6.1L18.2 3zm-1 16.2h1.6L7.9 4.7H6.2l11 14.5z" />
    </svg>
  );
}

function SocialIconLinkedIn() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6.5 8.5a2 2 0 1 1 0-4 2 2 0 0 1 0 4zM4.8 10h3.4v10H4.8V10zm5.5 0h3.3v1.4h.1c.5-.9 1.6-1.8 3.3-1.8 3.5 0 4.2 2.3 4.2 5.3V20h-3.4v-4.5c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V20h-3.4V10z" />
    </svg>
  );
}

function SocialIconYouTube() {
  return (
    <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M21.6 7.2a2.9 2.9 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.9 2.9 0 0 0-2 2A30 30 0 0 0 2 12a30 30 0 0 0 .4 4.8 2.9 2.9 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.9 2.9 0 0 0 2-2A30 30 0 0 0 22 12a30 30 0 0 0-.4-4.8zM10 15.2V8.8L15.6 12 10 15.2z" />
    </svg>
  );
}

const SOCIAL_CHANNELS: readonly SocialChannel[] = [
  {
    name: "Facebook",
    href: SOCIAL_LINKS.facebook,
    ariaLabel: "Visit OpenedTrade on Facebook",
    icon: <SocialIconFacebook />,
  },
  {
    name: "Instagram",
    href: SOCIAL_LINKS.instagram,
    ariaLabel: "Visit OpenedTrade on Instagram",
    icon: <SocialIconInstagram />,
  },
  {
    name: "X",
    href: SOCIAL_LINKS.twitter,
    ariaLabel: "Visit OpenedTrade on X / Twitter",
    icon: <SocialIconTwitterX />,
  },
  {
    name: "LinkedIn",
    href: SOCIAL_LINKS.linkedin,
    ariaLabel: "Visit OpenedTrade on LinkedIn",
    icon: <SocialIconLinkedIn />,
  },
  {
    name: "YouTube",
    href: SOCIAL_LINKS.youtube,
    ariaLabel: "Visit OpenedTrade on YouTube",
    icon: <SocialIconYouTube />,
  },
];

/**
 * Single-row site footer matching buyer2's light footer bar with OpenedTrade branding and social channels.
 */
export const SiteFooter = memo(function SiteFooter({ role = null }: SiteFooterProps) {
  const homeHref = useMemo(() => {
    if (role === "delivery-agent") return ROUTES.delivery.dashboard;
    if (role === "service-executor") return ROUTES.executor.dashboard;
    return ROUTES.login;
  }, [role]);

  const currentYear = new Date().getFullYear();

  return (
    <footer
      id="footer"
      role="contentinfo"
      aria-label="Site footer"
      className="border-t border-slate-200 bg-white py-4 text-slate-700 lg:py-3.5"
    >
      <div
        id="footer-bottom"
        className="mx-auto flex max-w-[1920px] flex-col items-center justify-between gap-4 px-4 md:flex-row lg:px-5 xl:px-6"
      >
        {/* Left: OpenedTrade Logo & Copyright */}
        <div className="flex flex-wrap items-center justify-center gap-3 text-center text-xs text-slate-500 md:justify-start md:text-left sm:text-sm">
          <OpenedTradeLogo size="xs" href={homeHref} />
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">|</span>
          <span>&copy; {currentYear} OpenedTrade.com. All rights reserved.</span>
        </div>

        {/* Right: Connect With Us & Social Media Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
            Connect With Us
          </span>
          <ul className="flex flex-wrap items-center gap-2" aria-label="Social media channels">
            {SOCIAL_CHANNELS.map((channel) => (
              <li key={channel.name}>
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-2xs transition-all duration-200 hover:scale-105 hover:border-amber-400 hover:bg-amber-400 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  aria-label={channel.ariaLabel}
                >
                  {channel.icon}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
});

SiteFooter.displayName = "SiteFooter";
