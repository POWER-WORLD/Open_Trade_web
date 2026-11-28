"use client";

import { memo, useCallback } from "react";

import { FooterBottom } from "@/components/layout/footer/FooterBottom";
import { FooterLinks } from "@/components/layout/footer/FooterLinks";
import { AppIcon } from "@/components/ui/AppIcon";

export const Footer = memo(function Footer() {
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <footer
      id="footer"
      role="contentinfo"
      aria-label="Site footer"
      className="bg-slate-50 text-slate-700 relative overflow-hidden border-t border-slate-200"
    >
      {/* Background Subtle Ambient Glow */}
      <div
        className="absolute top-0 right-1/4 h-72 w-72 rounded-full bg-amber-400/5 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-orange-400/5 blur-3xl pointer-events-none"
        aria-hidden="true"
      />

      {/* Back to top button */}
      <button
        id="back-to-top"
        type="button"
        onClick={scrollToTop}
        className="w-full bg-slate-100/90 hover:bg-amber-50/80 cursor-pointer transition-all duration-300 border-b border-slate-200 active:scale-[0.99] group relative z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500"
        aria-label="Back to top of page"
      >
        <div className="mx-auto max-w-[1920px] px-4 py-3 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700 lg:px-5 xl:px-6 group-hover:text-amber-800 transition-colors duration-200 flex items-center justify-center gap-2">
          <span>Back to Top</span>
          <AppIcon
            name="chevron-up" className="text-xs transition-transform group-hover:-translate-y-1 duration-250 text-amber-500"
            aria-hidden="true" />
        </div>
      </button>

      <FooterLinks />
      <FooterBottom />
    </footer>
  );
});
