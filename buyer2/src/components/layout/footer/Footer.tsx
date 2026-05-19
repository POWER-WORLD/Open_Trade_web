"use client";

import { FooterBottom } from "@/components/layout/footer/FooterBottom";
import { FooterLinks } from "@/components/layout/footer/FooterLinks";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer id="footer" className="bg-dark-bg text-white">
      <button
        id="back-to-top"
        type="button"
        onClick={scrollToTop}
        className="w-full bg-dark-tertiary hover:bg-dark-secondary cursor-pointer transition-all"
        aria-label="Back to top"
      >
        <div className="mx-auto max-w-[1920px] px-4 py-2.5 text-center font-medium lg:px-5 xl:px-6">Back to Top</div>
      </button>

      <FooterLinks />
      <FooterBottom />
    </footer>
  );
}

