"use client";

import { useState, useEffect, useRef, useCallback, useMemo, memo, FormEvent } from "react";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { AppIcon } from "@/components/ui/AppIcon";

interface FeatureDetail {
  title: string;
  description: string;
  badge?: string;
  icon?: string;
}

const FEATURE_DETAILS: Record<string, FeatureDetail> = {
  "about-us": {
    title: "About Us",
    description: "Learn about OpenedTrade's history, mission, and the incredible team building the future of global e-commerce.",
    icon: "fa-solid fa-circle-info"
  },
  "careers": {
    title: "Careers",
    description: "Join our fast-growing, remote-first global team. We're actively looking for passionate developers, product managers, and designers.",
    badge: "We're hiring!",
    icon: "fa-solid fa-briefcase"
  },
  "press-releases": {
    title: "Press & Media",
    description: "Read our latest announcements, news mentions, and media kits. Discover how OpenedTrade is making headlines in digital commerce.",
    icon: "fa-solid fa-newspaper"
  },
  "company-blog": {
    title: "Company Blog",
    description: "Articles, insights, and stories from the OpenedTrade team. Read about tech trends, customer stories, and business advice.",
    icon: "fa-solid fa-blog"
  },
  "investor-relations": {
    title: "Investor Relations",
    description: "Financial performance, corporate governance, shareholder information, and key growth metrics for OpenedTrade investors.",
    icon: "fa-solid fa-chart-line"
  },
  "sell-on-OpenedTrade": {
    title: "Sell on OpenedTrade",
    description: "Open your store to millions of customers. Benefit from low commission fees, robust fulfillment tools, and direct messaging.",
    badge: "Launch promo",
    icon: "fa-solid fa-shop"
  },
  "seller-resources-&-training": {
    title: "Seller Hub & Training",
    description: "Access video guides, tutorials, and documentations designed to help you optimize listings and boost your sales.",
    icon: "fa-solid fa-graduation-cap"
  },
  "seller-support": {
    title: "Seller Help Desk",
    description: "Dedicated 24/7 priority support channel for merchant inquiries, catalog management, and payment queries.",
    icon: "fa-solid fa-headset"
  },
  "commission-structure": {
    title: "Commission & Fees",
    description: "Transparent breakdown of selling tiers, processing fees, and premium subscription benefits with no hidden costs.",
    icon: "fa-solid fa-percent"
  },
  "seller-policies": {
    title: "Seller Policies",
    description: "Merchant standards, product safety guidelines, and code of conduct designed to keep OpenedTrade safe for everyone.",
    icon: "fa-solid fa-shield-halved"
  },
  "payment-methods": {
    title: "Accepted Payments",
    description: "We support Visa, Mastercard, PayPal, Amex, Apple Pay, Google Pay, and localized bank transfers safely.",
    icon: "fa-solid fa-credit-card"
  },
  "shipping-rates-&-policies": {
    title: "Shipping & Delivery",
    description: "Find estimated delivery times, tracking configurations, and calculated shipping rates based on your region.",
    icon: "fa-solid fa-truck"
  },
  "return-&-refund-policy": {
    title: "Returns & Refund Policy",
    description: "Our 30-day money-back guarantee. Print prepaid shipping labels and check conditions for immediate refunds.",
    icon: "fa-solid fa-rotate-left"
  },
  "track-shipment": {
    title: "Track Shipment",
    description: "Enter your tracking number or check your order history page for real-time dispatch and courier status.",
    icon: "fa-solid fa-location-dot"
  },
  "delivery-information": {
    title: "Delivery Options",
    description: "From contactless drop-offs to priority express shipping, explore the ways we get products to your door.",
    icon: "fa-solid fa-box"
  },
  "terms-of-service": {
    title: "Terms of Service",
    description: "The legal terms, user agreements, and contract terms governing the use of the OpenedTrade marketplace application.",
    icon: "fa-solid fa-gavel"
  },
  "privacy-policy": {
    title: "Privacy Policy",
    description: "Read how we collect, store, and utilize your personal information. OpenedTrade uses bank-level encryption.",
    icon: "fa-solid fa-user-lock"
  },
  "cookie-policy": {
    title: "Cookie Policy",
    description: "Details on how we use tracking cookies, local storage, and sessions to keep you logged in and optimize browsing.",
    icon: "fa-solid fa-cookie-bite"
  },
  "intellectual-property": {
    title: "Intellectual Property",
    description: "Reporting trademark or copyright infringement, brand protection, and legal licensing parameters on OpenedTrade.",
    icon: "fa-solid fa-copyright"
  },
  "accessibility": {
    title: "Accessibility Standards",
    description: "Our ongoing commitment to WCAG 2.1 compliance. Ensuring the site is accessible to screen-readers and keyboard controls.",
    icon: "fa-solid fa-universal-access"
  },
  "sitemap": {
    title: "Interactive Site Directory",
    description: "An organized index of categories, popular brands, and core pages to help indexers and customers navigate the site.",
    icon: "fa-solid fa-sitemap"
  }
};

interface FeaturePreviewModalProps {
  featureKey: string | null;
  onClose: () => void;
}

export const FeaturePreviewModal = memo(function FeaturePreviewModal({ featureKey, onClose }: FeaturePreviewModalProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info" } | null>(null);
  const [prevFeatureKey, setPrevFeatureKey] = useState(featureKey);
  const subscribeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (subscribeTimeoutRef.current) {
        clearTimeout(subscribeTimeoutRef.current);
      }
    };
  }, []);

  // Reset states when modal is opened for a new feature
  if (featureKey !== prevFeatureKey) {
    setPrevFeatureKey(featureKey);
    setEmail("");
    setStatus("idle");
    setToast(null);
  }

  // Handle ESC key to close modal
  useEffect(() => {
    if (!featureKey) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [featureKey, onClose]);

  const feature = useMemo(() => {
    if (!featureKey) return null;
    return (
      FEATURE_DETAILS[featureKey] || {
        title: "Coming Soon",
        description: "This page or service is currently under active development. Stay tuned for updates!",
        icon: "fa-solid fa-rocket",
      }
    );
  }, [featureKey]);

  const handleSubscribe = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setToast({
          message: "Please enter a valid email address.",
          variant: "error",
        });
        return;
      }

      if (!featureKey || !feature) return;

      setStatus("loading");
      setToast(null);

      // Simulate network request
      if (subscribeTimeoutRef.current) {
        clearTimeout(subscribeTimeoutRef.current);
      }
      subscribeTimeoutRef.current = setTimeout(() => {
        // Load existing notifications
        const storageKey = "openedtrade_feature_notifications";
        let existingSubs: Record<string, string[]> = {};
        try {
          existingSubs = JSON.parse(localStorage.getItem(storageKey) || "{}");
        } catch {
          existingSubs = {};
        }

        if (!existingSubs[featureKey]) {
          existingSubs[featureKey] = [];
        }

        if (existingSubs[featureKey].includes(email)) {
          setStatus("idle");
          setToast({
            message: `This email is already registered to receive updates for ${feature.title}.`,
            variant: "info",
          });
        } else {
          existingSubs[featureKey].push(email);
          localStorage.setItem(storageKey, JSON.stringify(existingSubs));
          setStatus("success");
          setToast({
            message: `Awesome! You will be notified when ${feature.title} is released.`,
            variant: "success",
          });
        }
      }, 1000);
    },
    [email, feature, featureKey],
  );

  if (!featureKey || !feature) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl transition-all duration-300 transform scale-100 p-6 sm:p-7 md:p-8">

        {/* Glow decoration */}
        <div className="absolute -right-16 -top-16 h-36 w-36 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-16 h-36 w-36 rounded-full bg-[#38bdf8]/10 blur-3xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
          aria-label="Close modal"
        >
          <AppIcon name="xmark" className="text-sm" />
        </button>

        {/* Modal Content */}
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-2xl text-amber-600">
            <AppIcon name={feature.icon} />
          </div>

          <div className="flex items-center gap-2 mb-2 flex-wrap justify-center">
            <h3 className="text-xl font-bold text-slate-900">{feature.title}</h3>
            {feature.badge && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
                {feature.badge}
              </span>
            )}
          </div>

          <p className="mb-6 text-sm text-slate-600 leading-relaxed max-w-md">
            {feature.description}
          </p>

          {/* Form */}
          <div className="w-full rounded-xl bg-slate-50/80 p-4 border border-slate-200">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-400">
              Get Notified on Launch
            </h4>

            {status === "success" ? (
              <div className="py-2 flex flex-col items-center">
                <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <AppIcon name="check" className="text-sm" />
                </div>
                <span className="text-sm font-medium text-emerald-300">Successfully Subscribed!</span>
                <p className="mt-1 text-xs text-gray-400">We&apos;ll alert you as soon as this goes live.</p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5 sm:flex-row sm:gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === "loading"}
                  placeholder="Enter your email address"
                  className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-300 transition-all disabled:opacity-50"
                  required
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="flex h-10 w-full sm:w-auto items-center justify-center rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50 gap-2 shrink-0 cursor-pointer"
                >
                  {status === "loading" ? (
                    <AppIcon name="spinner" className="animate-spin" />
                  ) : (
                    <>
                      <span>Notify Me</span>
                      <AppIcon name="bell" className="text-xs" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Local Toast Alert */}
      {toast && (
        <ResponseAlert
          message={toast.message}
          variant={toast.variant}
          key={toast.message}
        />
      )}
    </div>
  );
});
