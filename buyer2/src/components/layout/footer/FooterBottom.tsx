"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ResponseAlert } from "@/components/ui/ResponseAlert";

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
  const [mounted, setMounted] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(COUNTRIES[0]);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageOption>(LANGUAGES[0]);
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyOption>(CURRENCIES[0]);
  const [openDropdown, setOpenDropdown] = useState<"country" | "language" | "currency" | null>(null);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);

  useEffect(() => {
    setMounted(true);
    // Load persisted settings
    const savedCountry = localStorage.getItem("shophub_region");
    const savedLanguage = localStorage.getItem("shophub_language");
    const savedCurrency = localStorage.getItem("shophub_currency");

    if (savedCountry) {
      const found = COUNTRIES.find((c) => c.code === savedCountry);
      if (found) setSelectedCountry(found);
    }
    if (savedLanguage) {
      const found = LANGUAGES.find((l) => l.code === savedLanguage);
      if (found) setSelectedLanguage(found);
    }
    if (savedCurrency) {
      const found = CURRENCIES.find((c) => c.code === savedCurrency);
      if (found) setSelectedCurrency(found);
    }
  }, []);

  const handleCountrySelect = (country: CountryOption) => {
    setSelectedCountry(country);
    localStorage.setItem("shophub_region", country.code);
    setOpenDropdown(null);
    setToast({
      message: `Region updated to ${country.name} ${country.flag}`,
      variant: "success",
      key: Date.now(),
    });
  };

  const handleLanguageSelect = (lang: LanguageOption) => {
    setSelectedLanguage(lang);
    localStorage.setItem("shophub_language", lang.code);
    setOpenDropdown(null);
    setToast({
      message: `Language updated to ${lang.name} (${lang.code})`,
      variant: "success",
      key: Date.now(),
    });
  };

  const handleCurrencySelect = (curr: CurrencyOption) => {
    setSelectedCurrency(curr);
    localStorage.setItem("shophub_currency", curr.code);
    setOpenDropdown(null);
    setToast({
      message: `Currency updated to ${curr.name}`,
      variant: "success",
      key: Date.now(),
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

      <div id="footer-horizontal-links" className="bg-dark-bg border-t border-dark-tertiary py-3">
        <div className="mx-auto max-w-[1920px] px-4 lg:px-5 xl:px-6">
          <div className="flex flex-wrap justify-center items-center space-x-6 gap-y-2 text-sm text-gray-400">
            <Link href="/info/terms-of-service" className="hover:text-primary hover:underline transition-all">Terms of Service</Link>
            <Link href="/info/privacy-policy" className="hover:text-primary hover:underline transition-all">Privacy Policy</Link>
            <Link href="/info/cookie-policy" className="hover:text-primary hover:underline transition-all">Cookie Policy</Link>
            <Link href="/info/intellectual-property" className="hover:text-primary hover:underline transition-all">Intellectual Property</Link>
            <Link href="/info/accessibility" className="hover:text-primary hover:underline transition-all">Accessibility</Link>
            <Link href="/info/sitemap" className="hover:text-primary hover:underline transition-all">Sitemap</Link>
          </div>
        </div>
      </div>

      <div id="footer-bottom" className="bg-dark-bg border-t border-dark-tertiary py-4 lg:py-3.5">
        <div className="mx-auto flex max-w-[1920px] flex-col items-center space-y-4 px-4 md:flex-row md:justify-between md:space-y-0 lg:px-5 xl:px-6">
          <div className="text-sm text-gray-400 text-center md:text-left">
            © {new Date().getFullYear()} OpenedTrade. All rights reserved.
          </div>

          <div className="flex items-center space-x-3 w-full sm:w-auto justify-center">
            {/* Country Dropdown */}
            <div className="relative w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "country" ? null : "country")}
                className="flex w-full sm:w-auto items-center justify-between gap-2.5 rounded-lg border border-gray-700 bg-dark-tertiary px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-all hover:bg-gray-700 hover:border-gray-600 focus:outline-none cursor-pointer select-none min-w-[140px]"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "country"}
                aria-label="Select region"
              >
                <span className="flex items-center gap-1.5">
                  <span className="text-base">{selectedCountry.flag}</span>
                  <span>{selectedCountry.name}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-gray-400 transition-transform duration-200 ${openDropdown === "country" ? "rotate-180" : ""}`} />
              </button>

              {mounted && openDropdown === "country" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-52 max-h-64 overflow-y-auto rounded-xl border border-gray-700 bg-[#1e293b] p-1.5 shadow-2xl animate-fadeInUp select-none scrollbar-thin">
                  {COUNTRIES.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => handleCountrySelect(country)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${selectedCountry.code === country.code
                          ? "bg-primary text-dark-bg font-semibold shadow-md"
                          : "text-gray-300 hover:bg-dark-tertiary hover:text-white"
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
                className="flex w-full sm:w-auto items-center justify-between gap-2.5 rounded-lg border border-gray-700 bg-dark-tertiary px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-all hover:bg-gray-700 hover:border-gray-600 focus:outline-none cursor-pointer select-none min-w-[110px]"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "language"}
                aria-label="Select language"
              >
                <span className="flex items-center gap-1.5">
                  <i className="fa-solid fa-globe text-gray-400 text-xs sm:text-sm" />
                  <span>{selectedLanguage.name}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-gray-400 transition-transform duration-200 ${openDropdown === "language" ? "rotate-180" : ""}`} />
              </button>

              {mounted && openDropdown === "language" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-xl border border-gray-700 bg-[#1e293b] p-1.5 shadow-2xl animate-fadeInUp select-none">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => handleLanguageSelect(lang)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${selectedLanguage.code === lang.code
                          ? "bg-primary text-dark-bg font-semibold shadow-md"
                          : "text-gray-300 hover:bg-dark-tertiary hover:text-white"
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
                className="flex w-full sm:w-auto items-center justify-between gap-2.5 rounded-lg border border-gray-700 bg-dark-tertiary px-3.5 py-2 text-xs sm:text-sm font-medium text-white transition-all hover:bg-gray-700 hover:border-gray-600 focus:outline-none cursor-pointer select-none min-w-[110px]"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === "currency"}
                aria-label="Select currency"
              >
                <span className="flex items-center gap-1.5">
                  <span className="font-semibold text-primary">{selectedCurrency.symbol}</span>
                  <span>{selectedCurrency.code}</span>
                </span>
                <i className={`fa-solid fa-chevron-up text-[10px] text-gray-400 transition-transform duration-200 ${openDropdown === "currency" ? "rotate-180" : ""}`} />
              </button>

              {mounted && openDropdown === "currency" && (
                <div className="absolute bottom-full left-0 sm:right-0 sm:left-auto mb-2.5 z-50 w-44 max-h-64 overflow-y-auto rounded-xl border border-gray-700 bg-[#1e293b] p-1.5 shadow-2xl animate-fadeInUp select-none">
                  {CURRENCIES.map((curr) => (
                    <button
                      key={curr.code}
                      type="button"
                      onClick={() => handleCurrencySelect(curr)}
                      className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs sm:text-sm rounded-lg transition-all cursor-pointer ${selectedCurrency.code === curr.code
                          ? "bg-primary text-dark-bg font-semibold shadow-md"
                          : "text-gray-300 hover:bg-dark-tertiary hover:text-white"
                        }`}
                      role="option"
                      aria-selected={selectedCurrency.code === curr.code}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-bold text-xs">{curr.symbol}</span>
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

          <div className="mt-3 flex items-center space-x-3 md:mt-0 text-gray-400">
            <i className="fa-brands fa-cc-visa text-2xl hover:text-white transition-colors duration-200" title="Visa" />
            <i className="fa-brands fa-cc-mastercard text-2xl hover:text-white transition-colors duration-200" title="Mastercard" />
            <i className="fa-brands fa-cc-paypal text-2xl hover:text-white transition-colors duration-200" title="PayPal" />
            <i className="fa-brands fa-cc-amex text-2xl hover:text-white transition-colors duration-200" title="American Express" />
            <i className="fa-brands fa-cc-discover text-2xl hover:text-white transition-colors duration-200" title="Discover" />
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
