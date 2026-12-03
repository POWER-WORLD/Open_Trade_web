"use client";

import { memo, useCallback, useEffect, useRef, useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { AppIcon } from "@/components/ui/AppIcon";

interface FooterLinkItem {
  href: string;
  label: string;
}

interface FooterSection {
  id: string;
  title: string;
  links: FooterLinkItem[];
}

const FOOTER_SECTIONS: FooterSection[] = [
  {
    id: "get-to-know-us",
    title: "Get to Know Us",
    links: [
      { href: "/info/about-us", label: "About Us" },
      { href: "/info/careers", label: "Careers" },
      { href: "/info/press-releases", label: "Press Releases" },
      { href: "/info/company-blog", label: "Company Blog" },
      { href: "/info/investor-relations", label: "Investor Relations" },
    ],
  },
  {
    id: "for-buyers",
    title: "For Buyers",
    links: [
      { href: "/profile", label: "Your Account" },
      { href: "/orders", label: "Your Orders" },
      { href: "/orders?tab=orders", label: "Track Orders" },
      { href: "/info/return-&-refund-policy", label: "Returns Center" },
      { href: "/info/customer-service", label: "Customer Service" },
      { href: "/wishlist", label: "Wishlist" },
      { href: "/info/help-faqs", label: "Help & FAQs" },
    ],
  },
  {
    id: "for-sellers",
    title: "For Sellers",
    links: [
      { href: "/info/sell-on-openedtrade", label: "Sell on OpenedTrade" },
      { href: "/signup", label: "Seller Registration" },
      { href: "/login", label: "Seller Dashboard Login" },
      { href: "/info/seller-resources-&-training", label: "Seller Resources & Training" },
      { href: "/info/seller-support", label: "Seller Support" },
      { href: "/info/commission-structure", label: "Commission Structure" },
      { href: "/info/seller-policies", label: "Seller Policies" },
    ],
  },
  {
    id: "payment-shipping",
    title: "Payment & Shipping",
    links: [
      { href: "/info/payment-methods", label: "Payment Methods" },
      { href: "/info/shipping-rates-&-policies", label: "Shipping Rates & Policies" },
      { href: "/info/return-&-refund-policy", label: "Return & Refund Policy" },
      { href: "/orders?tab=orders", label: "Track Shipment" },
      { href: "/info/delivery-information", label: "Delivery Information" },
    ],
  },
];

export const FooterLinks = memo(function FooterLinks() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const subscribeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (subscribeTimeoutRef.current) {
        clearTimeout(subscribeTimeoutRef.current);
      }
    };
  }, []);

  const toggleSection = useCallback((id: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleSubscribe = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setToast({
        message: "Please enter a valid email address.",
        variant: "error",
        key: Date.now(),
      });
      return;
    }

    setStatus("loading");
    setToast(null);

    // Simulate newsletter subscription
    if (subscribeTimeoutRef.current) {
      clearTimeout(subscribeTimeoutRef.current);
    }
    subscribeTimeoutRef.current = setTimeout(() => {
      const storageKey = "openedtrade_newsletter_subscribers";
      let existing: string[] = [];
      try {
        existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
      } catch {
        existing = [];
      }

      if (existing.includes(email)) {
        setStatus("idle");
        setToast({
          message: "This email is already subscribed to our newsletter.",
          variant: "info",
          key: Date.now(),
        });
      } else {
        existing.push(email);
        localStorage.setItem(storageKey, JSON.stringify(existing));
        setStatus("success");
        setToast({
          message: "Thank you for subscribing to our newsletter!",
          variant: "success",
          key: Date.now(),
        });
        setEmail("");
      }
    }, 900);
  }, [email]);

  return (
    <div
      id="footer-main-links"
      className="bg-slate-50/90 backdrop-blur-md py-8 lg:py-10 relative z-10 border-b border-slate-200"
    >
      <div className="mx-auto grid max-w-[1920px] grid-cols-1 gap-6 px-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6 lg:px-5 xl:px-6">
        {/* Sections 1 to 4 with mobile accordion support */}
        {FOOTER_SECTIONS.map((section) => {
          const isAccordionOpen = Boolean(openSections[section.id]);
          const contentId = `footer-section-${section.id}`;
          const buttonId = `footer-btn-${section.id}`;

          return (
            <div key={section.id} className="border-b border-slate-200 pb-4 sm:border-b-0 sm:pb-0">
              {/* Desktop Header */}
              <h4 className="hidden sm:flex mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 items-center gap-2">
                <span className="h-3 w-1 rounded-full bg-amber-500" aria-hidden="true" />
                <span>{section.title}</span>
              </h4>

              {/* Mobile Accordion Toggle Header */}
              <button
                type="button"
                id={buttonId}
                aria-expanded={isAccordionOpen}
                aria-controls={contentId}
                onClick={() => toggleSection(section.id)}
                className="flex sm:hidden w-full items-center justify-between py-1 text-sm font-bold uppercase tracking-wider text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="h-3 w-1 rounded-full bg-amber-500" aria-hidden="true" />
                  <span>{section.title}</span>
                </span>
                <AppIcon
                  name={`fa-solid fa-chevron-down text-xs text-slate-500 transition-transform duration-200 ${
                    isAccordionOpen ? "rotate-180 text-amber-600" : ""
                  }`}
                  aria-hidden="true" />
              </button>

              {/* Links List (Always visible on sm+, accordion toggle on mobile) */}
              <nav
                id={contentId}
                aria-labelledby={buttonId}
                className={`${
                  isAccordionOpen ? "block mt-3" : "hidden sm:block"
                } transition-all duration-200`}
              >
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600">
                  {section.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
                      >
                        <AppIcon
                          name="angle-right" className="text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500"
                          aria-hidden="true" />
                        <span>{link.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          );
        })}

        {/* 5th Column: Connect With Us, Newsletter, App Badges */}
        <div className="pt-2 sm:pt-0">
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" aria-hidden="true" />
            <span>Connect With Us</span>
          </h4>

          {/* Social Icons */}
          <ul className="mb-5 flex flex-wrap gap-2.5 sm:gap-3" aria-label="Social media channels">
            <li>
              <a
                href="https://www.facebook.com/openedtrade/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Visit OpenedTrade on Facebook"
              >
                <AppIcon name="facebook-f" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.instagram.com/openedtrade/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Visit OpenedTrade on Instagram"
              >
                <AppIcon name="instagram" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://x.com/Openedtradein/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Visit OpenedTrade on Twitter / X"
              >
                <AppIcon name="x-twitter" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.linkedin.com/company/openedtrade/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Visit OpenedTrade on LinkedIn"
              >
                <AppIcon name="linkedin-in" aria-hidden="true" />
              </a>
            </li>
            <li>
              <a
                href="https://www.youtube.com/@Openedtrade"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                aria-label="Visit OpenedTrade on YouTube"
              >
                <AppIcon name="youtube" aria-hidden="true" />
              </a>
            </li>
          </ul>

          {/* Newsletter Box */}
          <div className="mb-5 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-2xs">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2.5 flex items-center gap-1.5">
              <AppIcon name="paper-plane" className="text-amber-500 text-xs" aria-hidden="true" />
              <span>Newsletter Signup</span>
            </h5>
            {status === "success" ? (
              <div
                role="status"
                aria-live="polite"
                className="text-xs sm:text-sm text-emerald-600 font-semibold py-1.5 flex items-center gap-2"
              >
                <AppIcon name="circle-check" className="text-base text-emerald-500" aria-hidden="true" />
                <span>Subscribed successfully!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} aria-label="Newsletter subscription form" className="flex flex-col gap-2 sm:flex-row sm:gap-0">
                <input
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === "loading"}
                  className="w-full flex-1 px-3 py-2 bg-white text-slate-900 rounded-xl sm:rounded-l-xl sm:rounded-r-none focus:outline-none text-xs sm:text-sm border border-slate-300 focus:border-amber-500 focus:ring-1 focus:ring-amber-400 transition-all disabled:opacity-50"
                  aria-label="Email address for newsletter"
                  required
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full sm:w-auto bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 font-bold px-4 py-2 rounded-xl sm:rounded-r-xl sm:rounded-l-none transition-all flex items-center justify-center disabled:opacity-50 min-w-[48px] shrink-0 cursor-pointer active:scale-95 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  aria-label="Subscribe to newsletter"
                >
                  {status === "loading" ? (
                    <AppIcon name="spinner" className="animate-spin text-sm" aria-hidden="true" />
                  ) : (
                    <AppIcon name="paper-plane" className="text-xs" aria-hidden="true" />
                  )}
                </button>
              </form>
            )}
          </div>

          {/* App Download Badges */}
          <div className="flex flex-wrap gap-2.5" aria-label="Mobile app download links">
            <a
              href="https://play.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-90 transition-all hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
              aria-label="Get OpenedTrade on Google Play"
            >
              <Image
                src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg"
                alt="Get it on Google Play"
                width={135}
                height={40}
                className="h-9 w-auto"
                unoptimized
              />
            </a>
            <a
              href="https://apps.apple.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-90 transition-all hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-lg"
              aria-label="Download OpenedTrade on the App Store"
            >
              <Image
                src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg"
                alt="Download on the App Store"
                width={120}
                height={40}
                className="h-9 w-auto"
                unoptimized
              />
            </a>
          </div>
        </div>
      </div>

      {toast && (
        <ResponseAlert
          message={toast.message}
          variant={toast.variant}
          key={toast.key}
        />
      )}
    </div>
  );
});
