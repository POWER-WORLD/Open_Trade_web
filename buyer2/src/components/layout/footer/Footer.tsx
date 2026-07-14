"use client";

import { FooterBottom } from "@/components/layout/footer/FooterBottom";
import { FooterLinks } from "@/components/layout/footer/FooterLinks";

export function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer id="footer" className="bg-dark-bg text-white relative">
      <button
        id="back-to-top"
        type="button"
        onClick={scrollToTop}
        className="w-full bg-dark-tertiary hover:bg-[#4a5d78] cursor-pointer transition-all border-b border-gray-800/20 active:scale-[0.99] group"
        aria-label="Back to top"
      >
        <div className="mx-auto max-w-[1920px] px-4 py-2.5 text-center font-medium lg:px-5 xl:px-6 hover:text-primary transition-colors duration-250 flex items-center justify-center gap-1.5">
          <span>Back to Top</span>
          <i className="fa-solid fa-chevron-up text-xs transition-transform group-hover:-translate-y-0.5 duration-200" />
        </div>
      </button>

      <FooterLinks />
      <FooterBottom />
    </footer>
  );
}
