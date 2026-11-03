"use client";

import { useState, FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ResponseAlert } from "@/components/ui/ResponseAlert";

export function FooterLinks() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);

  const handleSubscribe = (e: FormEvent) => {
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

    // Simulate API call
    setTimeout(() => {
      const storageKey = "shophub_newsletter_subscribers";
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
      }
    }, 1000);
  };

  return (
    <div id="footer-main-links" className="bg-slate-50/90 backdrop-blur-md py-10 lg:py-8 relative z-10 border-b border-slate-200">
      <div className="mx-auto grid max-w-[1920px] grid-cols-1 gap-8 px-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6 lg:px-5 xl:px-6">
        <div>
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" />
            Get to Know Us
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/info/about-us" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>About Us</span>
              </Link>
            </li>
            <li>
              <Link href="/info/careers" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Careers</span>
              </Link>
            </li>
            <li>
              <Link href="/info/press-releases" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Press Releases</span>
              </Link>
            </li>
            <li>
              <Link href="/info/company-blog" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Company Blog</span>
              </Link>
            </li>
            <li>
              <Link href="/info/investor-relations" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Investor Relations</span>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" />
            For Buyers
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/profile" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Your Account</span>
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Your Orders</span>
              </Link>
            </li>
            <li>
              <Link href="/orders?tab=orders" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Track Orders</span>
              </Link>
            </li>
            <li>
              <Link href="/info/return-&-refund-policy" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Returns Center</span>
              </Link>
            </li>
            <li>
              <Link href="/info/customer-service" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Customer Service</span>
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Wishlist</span>
              </Link>
            </li>
            <li>
              <Link href="/info/help-faqs" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Help &amp; FAQs</span>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" />
            For Sellers
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/info/sell-on-shophub" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Sell on ShopHub</span>
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Seller Registration</span>
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Seller Dashboard Login</span>
              </Link>
            </li>
            <li>
              <Link href="/info/seller-resources-&-training" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Seller Resources &amp; Training</span>
              </Link>
            </li>
            <li>
              <Link href="/info/seller-support" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Seller Support</span>
              </Link>
            </li>
            <li>
              <Link href="/info/commission-structure" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Commission Structure</span>
              </Link>
            </li>
            <li>
              <Link href="/info/seller-policies" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Seller Policies</span>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" />
            Payment &amp; Shipping
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/info/payment-methods" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Payment Methods</span>
              </Link>
            </li>
            <li>
              <Link href="/info/shipping-rates-&-policies" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Shipping Rates &amp; Policies</span>
              </Link>
            </li>
            <li>
              <Link href="/info/return-&-refund-policy" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Return &amp; Refund Policy</span>
              </Link>
            </li>
            <li>
              <Link href="/orders?tab=orders" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Track Shipment</span>
              </Link>
            </li>
            <li>
              <Link href="/info/delivery-information" className="hover:text-amber-600 transition-all duration-200 flex items-center gap-1.5 group">
                <i className="fa-solid fa-angle-right text-[10px] opacity-0 -ml-2 group-hover:opacity-100 group-hover:ml-0 transition-all text-amber-500" />
                <span>Delivery Information</span>
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3.5 text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="h-3 w-1 rounded-full bg-amber-500" />
            Connect With Us
          </h4>
          <div className="mb-5 flex flex-wrap gap-2.5 sm:gap-3">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-xs" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-xs" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-xs" aria-label="Twitter"><i className="fa-brands fa-twitter" /></a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-xs" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-slate-200 text-slate-700 transition-all duration-250 hover:bg-amber-400 hover:text-slate-950 hover:border-amber-400 hover:scale-110 shadow-xs" aria-label="Youtube"><i className="fa-brands fa-youtube" /></a>
          </div>

          <div className="mb-5 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-xs">
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2.5 flex items-center gap-1.5">
              <i className="fa-regular fa-paper-plane text-amber-500 text-xs" />
              <span>Newsletter Signup</span>
            </h5>
            {status === "success" ? (
              <div className="text-sm text-emerald-400 font-medium py-1.5 flex items-center gap-2 animate-fadeIn">
                <i className="fa-solid fa-circle-check text-base animate-bounce" />
                <span>Subscribed successfully!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2 sm:flex-row sm:gap-0">
                <input
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === "loading"}
                  className="w-full flex-1 px-3 py-2 bg-white text-slate-900 rounded-xl sm:rounded-l-xl sm:rounded-r-none focus:outline-none text-xs sm:text-sm border border-slate-700 focus:border-primary focus:ring-1 focus:ring-primary/40 transition-all disabled:opacity-50"
                  aria-label="Newsletter email"
                  required
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full sm:w-auto bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 font-bold shadow-xs px-4 py-2 rounded-xl sm:rounded-r-xl sm:rounded-l-none transition-all flex items-center justify-center disabled:opacity-50 min-w-[48px] shrink-0 cursor-pointer active:scale-95 shadow-md"
                  aria-label="Subscribe newsletter"
                >
                  {status === "loading" ? (
                    <i className="fa-solid fa-spinner animate-spin text-sm" />
                  ) : (
                    <i className="fa-solid fa-paper-plane text-xs" />
                  )}
                </button>
              </form>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-90 transition-all hover:scale-[1.03]" aria-label="Google Play badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" width={135} height={40} className="h-9 w-auto" unoptimized />
            </a>
            <a href="https://apps.apple.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-90 transition-all hover:scale-[1.03]" aria-label="App Store badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="Download on the App Store" width={120} height={40} className="h-9 w-auto" unoptimized />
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
}
