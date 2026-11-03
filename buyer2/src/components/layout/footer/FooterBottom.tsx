"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";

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
  { name: "Spanish", code: "ES" },
  { name: "French", code: "FR" },
  { name: "German", code: "DE" },
  { name: "Japanese", code: "JA" },
];

const CURRENCIES: CurrencyOption[] = [
  { name: "USD $", symbol: "$", code: "USD" },
  { name: "EUR €", symbol: "€", code: "EUR" },
  { name: "GBP £", symbol: "£", code: "GBP" },
  { name: "CAD $", symbol: "$", code: "CAD" },
  { name: "AUD $", symbol: "$", code: "AUD" },
  { name: "JPY ¥", symbol: "¥", code: "JPY" },
];

export function FooterBottom() {
  const toastCountRef = useRef(0);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(() => {
    if (typeof window === "undefined") return COUNTRIES[0];
    const saved = localStorage.getItem("shophub_region");
    return (saved && COUNTRIES.find((c) => c.code === saved)) || COUNTRIES[0];
  });
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(() => {
    if (typeof window === "undefined") return LANGUAGES[0];
    const saved = localStorage.getItem("shophub_language");
    return (saved && LANGUAGES.find((l) => l.code === saved)) || LANGUAGES[0];
  });
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(() => {
    if (typeof window === "undefined") return CURRENCIES[0];
    const saved = localStorage.getItem("shophub_currency");
    return (saved && CURRENCIES.find((c) => c.code === saved)) || CURRENCIES[0];
  });
  const [openDropdown, setOpenDropdown] = useState<"country" | "language" | "currency" | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);

  const handleCountrySelect = (country: CountryOption) => {
    setSelectedCountry(country);
    localStorage.setItem("shophub_region", country.code);
    setOpenDropdown(null);
    toastCountRef.current += 1;
    setToast({
      message: `Region updated to ${country.name} ${country.flag}`,
      variant: "success",
      key: toastCountRef.current,
    });
  };

  const handleLanguageSelect = (lang: LanguageOption) => {
    setSelectedLanguage(lang);
    localStorage.setItem("shophub_language", lang.code);
    setOpenDropdown(null);
    toastCountRef.current += 1;
    setToast({
      message: `Language updated to ${lang.name} (${lang.code})`,
      variant: "success",
      key: toastCountRef.current,
    });
  };

  const handleCurrencySelect = (curr: CurrencyOption) => {
    setSelectedCurrency(curr);
    localStorage.setItem("shophub_currency", curr.code);
    setOpenDropdown(null);
    toastCountRef.current += 1;
    setToast({
      message: `Currency updated to ${curr.name}`,
      variant: "success",
      key: toastCountRef.current,
    });
  };

  return (
    <>
      {/* Click-outside backdrop layer */}
      {openDropdown && (
        <div
          className="fixed inset-0 z-40 bg-transparent cursor-default"
          onClick={() => setOpenDropdown(null)}
        />
      )}

      <div id="footer-horizontal-links" className="bg-slate-100/70 border-t border-slate-200 py-3 relative z-10">
        <div className="mx-auto max-w-[1920px] px-4 lg:px-5 xl:px-6">
          <div className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600 font-medium">
            <Link href="/info/terms-of-service" className="hover:text-amber-600 transition-all duration-200">Terms of Service</Link>
            <span className="text-slate-300 font-mono">•</span>
            <Link href="/info/privacy-policy" className="hover:text-amber-600 transition-all duration-200">Privacy Policy</Link>
            <span className="text-slate-300 font-mono">•</span>
            <Link href="/info/cookie-policy" className="hover:text-amber-600 transition-all duration-200">Cookie Policy</Link>
            <span className="text-slate-300 font-mono">•</span>
            <Link href="/info/intellectual-property" className="hover:text-amber-600 transition-all duration-200">Intellectual Property</Link>
            <span className="text-slate-300 font-mono">•</span>
            <Link href="/info/accessibility" className="hover:text-amber-600 transition-all duration-200">Accessibility</Link>
            <span className="text-slate-300 font-mono">•</span>
            <Link href="/info/sitemap" className="hover:text-amber-600 transition-all duration-200">Sitemap</Link>
          </div>
        </div>
      </div>

      <div id="footer-bottom" className="bg-white border-t border-slate-200 py-4 lg:py-3.5 relative z-10">
        <div className="mx-auto flex max-w-[1920px] flex-col items-center space-y-4 px-4 md:flex-row md:justify-between md:space-y-0 lg:px-5 xl:px-6">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 text-xs sm:text-sm text-slate-500 text-center md:text-left">
            <OpenedTradeLogo size="xs" />
            <span className="hidden sm:inline text-slate-300">|</span>
            <span>© {new Date().getFullYear()} OpenedTrade.com. All rights reserved.</span>
          </div>

          <div className="flex items-center space-x-2.5 sm:space-x-3 w-full sm:w-auto justify-center">
            {/* Country Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "country" ? null : "country")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer select-none min-w-[140px] shadow-2xs"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "country"}
                aria-label="Select region"
              >
                <span className="flex items-center gap-1.5">
                  <span className="text-base">{selectedCountry.flag}</span>
                  <span>{selectedCountry.name}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${openDropdown === "country" ? "rotate-180 text-amber-500" : ""}`} />
              </button>

              {openDropdown === "country" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-52 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin">
                  {COUNTRIES.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleCountrySelect(country)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer ${selectedCountry.code === country.code
                          ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                          : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      role="option"
                      aria-selected={selectedCountry.code === country.code}
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-base">{country.flag}</span>
                        <span>{country.name}</span>
                      </span>
                      {selectedCountry.code === country.code && (
                        <i className="fa-solid fa-check text-xs" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Language Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "language" ? null : "language")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer select-none min-w-[110px] shadow-2xs"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "language"}
                aria-label="Select language"
              >
                <span className="flex items-center gap-1.5">
                  <i className="fa-solid fa-globe text-amber-500 text-xs" />
                  <span>{selectedLanguage.name}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${openDropdown === "language" ? "rotate-180 text-amber-500" : ""}`} />
              </button>

              {openDropdown === "language" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageSelect(lang)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer ${selectedLanguage.code === lang.code
                          ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                          : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      role="option"
                      aria-selected={selectedLanguage.code === lang.code}
                    >
                      <span>{lang.name}</span>
                      {selectedLanguage.code === lang.code && (
                        <i className="fa-solid fa-check text-xs" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Currency Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "currency" ? null : "currency")}
                className="flex w-full sm:w-auto items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 transition-all hover:bg-amber-50 hover:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-400/40 cursor-pointer select-none min-w-[110px] shadow-2xs"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "currency"}
                aria-label="Select currency"
              >
                <span className="flex items-center gap-1.5">
                  <span className="font-extrabold text-amber-500 text-xs sm:text-sm">{selectedCurrency.symbol}</span>
                  <span>{selectedCurrency.code}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-slate-400 transition-transform duration-200 ${openDropdown === "currency" ? "rotate-180 text-amber-500" : ""}`} />
              </button>

              {openDropdown === "currency" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin">
                  {CURRENCIES.map((curr) => (
                    <button
                      key={curr.code}
                      type="button"
                      onClick={() => handleCurrencySelect(curr)}
                      className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs sm:text-sm rounded-xl transition-all cursor-pointer ${selectedCurrency.code === curr.code
                          ? "bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 text-slate-950 font-bold shadow-xs"
                          : "text-slate-700 hover:bg-amber-50 hover:text-amber-950"
                        }`}
                      role="option"
                      aria-selected={selectedCurrency.code === curr.code}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-extrabold text-xs">{curr.symbol}</span>
                        <span>{curr.name}</span>
                      </span>
                      {selectedCurrency.code === curr.code && (
                        <i className="fa-solid fa-check text-xs" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-center space-x-3.5 md:mt-0 text-slate-400">
            <i className="fa-brands fa-cc-visa text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Visa" />
            <i className="fa-brands fa-cc-mastercard text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Mastercard" />
            <i className="fa-brands fa-cc-paypal text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="PayPal" />
            <i className="fa-brands fa-cc-amex text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="American Express" />
            <i className="fa-brands fa-cc-discover text-2xl hover:text-amber-600 transition-colors duration-200 hover:scale-110" title="Discover" />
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
    </>
  );
}
