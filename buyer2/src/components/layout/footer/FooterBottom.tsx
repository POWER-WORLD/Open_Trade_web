"use client";

import { useState, useRef, useEffect, useCallback, memo } from "react";
import Link from "next/link";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { AppIcon } from "@/components/ui/AppIcon";

interface CountryOption {
  name: string;
  code: string;
  flag: string;
}

interface LanguageOption {
  name: string;
  code: string;
}

interface CurrencyOption {
  name: string;
  symbol: string;
  code: string;
}

const COUNTRIES: CountryOption[] = [
  { name: "India", code: "IN", flag: "🇮🇳" },
  { name: "United States", code: "US", flag: "🇺🇸" },
  { name: "United Kingdom", code: "GB", flag: "🇬🇧" },
  { name: "Canada", code: "CA", flag: "🇨🇦" },
  { name: "Australia", code: "AU", flag: "🇦🇺" },
  { name: "Germany", code: "DE", flag: "🇩🇪" },
  { name: "France", code: "FR", flag: "🇫🇷" },
  { name: "Japan", code: "JP", flag: "🇯🇵" },
];

const LANGUAGES: LanguageOption[] = [
  { name: "English", code: "EN" },
  { name: "Hindi", code: "HI" },
  { name: "Spanish", code: "ES" },
  { name: "French", code: "FR" },
  { name: "German", code: "DE" },
  { name: "Japanese", code: "JA" },
];

const CURRENCIES: CurrencyOption[] = [
  { name: "INR ₹", symbol: "₹", code: "INR" },
  { name: "USD $", symbol: "$", code: "USD" },
  { name: "EUR €", symbol: "€", code: "EUR" },
  { name: "GBP £", symbol: "£", code: "GBP" },
  { name: "CAD $", symbol: "$", code: "CAD" },
  { name: "AUD $", symbol: "$", code: "AUD" },
  { name: "JPY ¥", symbol: "¥", code: "JPY" },
];

export const FooterBottom = memo(function FooterBottom() {
  const toastCountRef = useRef(0);
  const countryBtnRef = useRef<HTMLButtonElement | null>(null);
  const languageBtnRef = useRef<HTMLButtonElement | null>(null);
  const currencyBtnRef = useRef<HTMLButtonElement | null>(null);

  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(() => {
    if (typeof window === "undefined") return COUNTRIES[0];
    const saved = localStorage.getItem("openedtrade_region");
    return (saved && COUNTRIES.find((c) => c.code === saved)) || COUNTRIES[0];
  });
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(() => {
    if (typeof window === "undefined") return LANGUAGES[0];
    const saved = localStorage.getItem("openedtrade_language");
    return (saved && LANGUAGES.find((l) => l.code === saved)) || LANGUAGES[0];
  });
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(() => {
    if (typeof window === "undefined") return CURRENCIES[0];
    const saved = localStorage.getItem("openedtrade_currency");
    return (saved && CURRENCIES.find((c) => c.code === saved)) || CURRENCIES[0];
  });
  const [openDropdown, setOpenDropdown] = useState<"country" | "language" | "currency" | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);

  // Close dropdown on outside click or escape
  useEffect(() => {
    if (!openDropdown) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const current = openDropdown;
        setOpenDropdown(null);
        if (current === "country") countryBtnRef.current?.focus();
        if (current === "language") languageBtnRef.current?.focus();
        if (current === "currency") currencyBtnRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [openDropdown]);

  const handleListboxKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      return;
    }

    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
    );
    if (options.length === 0) return;

    event.preventDefault();
    const currentIndex = options.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === "Home") {
      options[0]?.focus();
      return;
    }
    if (event.key === "End") {
      options[options.length - 1]?.focus();
      return;
    }
    if (event.key === "ArrowDown") {
      const next = currentIndex === -1 ? 0 : (currentIndex + 1) % options.length;
      options[next]?.focus();
      return;
    }
    if (event.key === "ArrowUp") {
      const prev = currentIndex === -1 ? options.length - 1 : (currentIndex - 1 + options.length) % options.length;
      options[prev]?.focus();
    }
  }, []);

  const handleCountrySelect = useCallback((country: CountryOption) => {
    setSelectedCountry(country);
    if (typeof window !== "undefined") {
      localStorage.setItem("openedtrade_region", country.code);
    }
    setOpenDropdown(null);
    countryBtnRef.current?.focus();
    toastCountRef.current += 1;
    setToast({
      message: `Region updated to ${country.name} ${country.flag}`,
      variant: "success",
      key: toastCountRef.current,
    });
  }, []);

  const handleLanguageSelect = useCallback((lang: LanguageOption) => {
    setSelectedLanguage(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("openedtrade_language", lang.code);
    }
    setOpenDropdown(null);
    languageBtnRef.current?.focus();
    toastCountRef.current += 1;
    setToast({
      message: `Language updated to ${lang.name} (${lang.code})`,
      variant: "success",
      key: toastCountRef.current,
    });
  }, []);

  const handleCurrencySelect = useCallback((curr: CurrencyOption) => {
    setSelectedCurrency(curr);
    if (typeof window !== "undefined") {
      localStorage.setItem("openedtrade_currency", curr.code);
    }
    setOpenDropdown(null);
    currencyBtnRef.current?.focus();
    toastCountRef.current += 1;
    setToast({
      message: `Currency updated to ${curr.name}`,
      variant: "success",
      key: toastCountRef.current,
    });
  }, []);

  return (
    <>
      {/* Click-outside backdrop layer */}
      {openDropdown && (
        <div
          className="fixed inset-0 z-40 bg-transparent cursor-default"
          onClick={() => setOpenDropdown(null)}
          aria-hidden="true"
        />
      )}

      {/* Horizontal Legal & Policy Links */}
      <nav
        id="footer-horizontal-links"
        aria-label="Legal and policy links"
        className="bg-slate-100/70 border-t border-slate-200 py-3 relative z-10"
      >
        <div className="mx-auto max-w-[1920px] px-4 lg:px-5 xl:px-6">
          <div className="flex flex-wrap justify-center items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-600 font-medium">
            <Link
              href="/info/terms-of-service"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Terms of Service
            </Link>
            <span className="text-slate-300 font-mono" aria-hidden="true">•</span>
            <Link
              href="/info/privacy-policy"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Privacy Policy
            </Link>
            <span className="text-slate-300 font-mono" aria-hidden="true">•</span>
            <Link
              href="/info/cookie-policy"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Cookie Policy
            </Link>
            <span className="text-slate-300 font-mono" aria-hidden="true">•</span>
            <Link
              href="/info/intellectual-property"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Intellectual Property
            </Link>
            <span className="text-slate-300 font-mono" aria-hidden="true">•</span>
            <Link
              href="/info/accessibility"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Accessibility
            </Link>
            <span className="text-slate-300 font-mono" aria-hidden="true">•</span>
            <Link
              href="/info/sitemap"
              className="hover:text-amber-600 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded py-0.5"
            >
              Sitemap
            </Link>
          </div>
        </div>
      </nav>

      {/* Footer Bottom Bar with Copyright & Regional Selectors */}
      <div
        id="footer-bottom"
        className="bg-white border-t border-slate-200 py-4 lg:py-3.5 relative z-10"
      >
        <div className="mx-auto flex max-w-[1920px] flex-col items-center space-y-4 px-4 md:flex-row md:justify-between md:space-y-0 lg:px-5 xl:px-6">
          {/* Logo & Copyright */}
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs sm:text-sm text-slate-500 text-center md:text-left">
            <OpenedTradeLogo size="xs" />
            <span className="hidden sm:inline text-slate-300" aria-hidden="true">|</span>
            <span>© {new Date().getFullYear()} OpenedTrade.com. All rights reserved.</span>
          </div>

          {/* Region, Language, Currency Dropdowns */}
          <div className="flex flex-wrap items-center space-x-2 sm:space-x-3 w-full sm:w-auto justify-center">
            {/* Country Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                ref={countryBtnRef}
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "country" ? null : "country")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer select-none min-w-[130px] shadow-2xs"
                aria-haspopup="listbox"
                aria-controls="country-listbox"
                aria-expanded={openDropdown === "country"}
                aria-label="Select country/region"
              >
                <span className="flex items-center gap-1.5">
                  <span className="text-base" aria-hidden="true">{selectedCountry.flag}</span>
                  <span>{selectedCountry.name}</span>
                </span>
                <AppIcon
                  name={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${
                    openDropdown === "country" ? "rotate-180 text-amber-500" : ""
                  }`}
                  aria-hidden="true" />
              </button>

              {openDropdown === "country" && (
                <div
                  id="country-listbox"
                  role="listbox"
                  aria-label="Country or region options"
                  onKeyDown={handleListboxKeyDown}
                  className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-52 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin"
                >
                  {COUNTRIES.map((country) => {
                    const isSelected = selectedCountry.code === country.code;
                    return (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => handleCountrySelect(country)}
                        role="option"
                        aria-selected={isSelected}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isSelected
                            ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                            : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-base" aria-hidden="true">{country.flag}</span>
                          <span>{country.name}</span>
                        </span>
                        {isSelected && (
                          <AppIcon name="check" className="text-xs" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Language Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                ref={languageBtnRef}
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "language" ? null : "language")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer select-none min-w-[110px] shadow-2xs"
                aria-haspopup="listbox"
                aria-controls="language-listbox"
                aria-expanded={openDropdown === "language"}
                aria-label="Select language"
              >
                <span className="flex items-center gap-1.5">
                  <AppIcon name="globe" className="text-amber-500 text-xs" aria-hidden="true" />
                  <span>{selectedLanguage.name}</span>
                </span>
                <AppIcon
                  name={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${
                    openDropdown === "language" ? "rotate-180 text-amber-500" : ""
                  }`}
                  aria-hidden="true" />
              </button>

              {openDropdown === "language" && (
                <div
                  id="language-listbox"
                  role="listbox"
                  aria-label="Language options"
                  onKeyDown={handleListboxKeyDown}
                  className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin"
                >
                  {LANGUAGES.map((lang) => {
                    const isSelected = selectedLanguage.code === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => handleLanguageSelect(lang)}
                        role="option"
                        aria-selected={isSelected}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isSelected
                            ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                            : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      >
                        <span>{lang.name}</span>
                        {isSelected && (
                          <AppIcon name="check" className="text-xs" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Currency Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                ref={currencyBtnRef}
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "currency" ? null : "currency")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 cursor-pointer select-none min-w-[110px] shadow-2xs"
                aria-haspopup="listbox"
                aria-controls="currency-listbox"
                aria-expanded={openDropdown === "currency"}
                aria-label="Select currency"
              >
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-amber-500 text-xs sm:text-sm">{selectedCurrency.symbol}</span>
                  <span>{selectedCurrency.code}</span>
                </span>
                <AppIcon
                  name={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${
                    openDropdown === "currency" ? "rotate-180 text-amber-500" : ""
                  }`}
                  aria-hidden="true" />
              </button>

              {openDropdown === "currency" && (
                <div
                  id="currency-listbox"
                  role="listbox"
                  aria-label="Currency options"
                  onKeyDown={handleListboxKeyDown}
                  className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin"
                >
                  {CURRENCIES.map((curr) => {
                    const isSelected = selectedCurrency.code === curr.code;
                    return (
                      <button
                        key={curr.code}
                        type="button"
                        onClick={() => handleCurrencySelect(curr)}
                        role="option"
                        aria-selected={isSelected}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isSelected
                            ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                            : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="font-extrabold text-xs">{curr.symbol}</span>
                          <span>{curr.name}</span>
                        </span>
                        {isSelected && (
                          <AppIcon name="check" className="text-xs" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Payment Card Badges */}
          <ul
            className="mt-3 flex items-center space-x-3.5 md:mt-0 text-slate-400"
            aria-label="Accepted payment methods"
          >
            <li><AppIcon name="cc-visa" className="text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Visa" aria-label="Visa" /></li>
            <li><AppIcon name="cc-mastercard" className="text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Mastercard" aria-label="Mastercard" /></li>
            <li><AppIcon name="cc-paypal" className="text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="PayPal" aria-label="PayPal" /></li>
            <li><AppIcon name="cc-amex" className="text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="American Express" aria-label="American Express" /></li>
            <li><AppIcon name="cc-discover" className="text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Discover" aria-label="Discover" /></li>
          </ul>
        </div>
      </div>

      {toast && (
        <ResponseAlert
          message={toast.message}
          variant={toast.variant}
          key={toast.key}
        />
      )}
    </>
  );
});
