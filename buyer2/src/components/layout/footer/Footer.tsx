"use client";

import { FooterBottom } from "@/components/layout/footer/FooterBottom";
import { FooterLinks } from "@/components/layout/footer/FooterLinks";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer id="footer" className="bg-dark-bg text-white relative overflow-hidden border-t border-slate-800/80">
      {/* Background Subtle Ambient Glow */}
      <div className="absolute top-0 right-1/4 h-72 w-72 rounded-full bg-primary/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-blue-500/5 blur-3xl pointer-events-none" />

      <button
        id="back-to-top"
        type="button"
        onClick={scrollToTop}
        className="w-full bg-dark-tertiary/80 hover:bg-dark-tertiary cursor-pointer transition-all duration-300 border-b border-gray-800/40 active:scale-[0.99] group relative z-10"
        aria-label="Back to top"
      >
        <div className="mx-auto max-w-[1920px] px-4 py-3 text-center text-xs sm:text-sm font-semibold uppercase tracking-wider text-gray-300 lg:px-5 xl:px-6 group-hover:text-primary transition-colors duration-200 flex items-center justify-center gap-2">
          <span>Back to Top</span>
          <i className="fa-solid fa-chevron-up text-xs transition-transform group-hover:-translate-y-1 duration-250" />
        </div>
      </button>

      <FooterLinks />
      <FooterBottom />
    </footer>
  );
}
