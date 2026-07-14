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
      } catch (err) {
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
    <div id="footer-main-links" className="bg-dark-secondary py-7 lg:py-6">
      <div className="mx-auto grid max-w-[1920px] grid-cols-1 gap-5 px-4 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4 lg:px-5 xl:px-6">
        <div>
          <h4 className="mb-3 text-base font-semibold">Get to Know Us</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>
              <Link href="/info/about-us" className="hover:text-primary hover:underline transition-colors">
                About Us
              </Link>
            </li>
            <li>
              <Link href="/info/careers" className="hover:text-primary hover:underline transition-colors">
                Careers
              </Link>
            </li>
            <li>
              <Link href="/info/press-releases" className="hover:text-primary hover:underline transition-colors">
                Press Releases
              </Link>
            </li>
            <li>
              <Link href="/info/company-blog" className="hover:text-primary hover:underline transition-colors">
                Company Blog
              </Link>
            </li>
            <li>
              <Link href="/info/investor-relations" className="hover:text-primary hover:underline transition-colors">
                Investor Relations
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">For Buyers</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>
              <Link href="/profile" className="hover:text-primary hover:underline transition-colors">
                Your Account
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary hover:underline transition-colors">
                Your Orders
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary hover:underline transition-colors">
                Track Orders
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary hover:underline transition-colors">
                Returns Center
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary hover:underline transition-colors">
                Customer Service
              </Link>
            </li>
            <li>
              <Link href="/wishlist" className="hover:text-primary hover:underline transition-colors">
                Wishlist
              </Link>
            </li>
            <li>
              <Link href="/settings" className="hover:text-primary hover:underline transition-colors">
                Help &amp; FAQs
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">For Sellers</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>
              <Link href="/info/sell-on-shophub" className="hover:text-primary hover:underline transition-colors">
                Sell on ShopHub
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:text-primary hover:underline transition-colors">
                Seller Registration
              </Link>
            </li>
            <li>
              <Link href="/login" className="hover:text-primary hover:underline transition-colors">
                Seller Dashboard Login
              </Link>
            </li>
            <li>
              <Link href="/info/seller-resources-&-training" className="hover:text-primary hover:underline transition-colors">
                Seller Resources &amp; Training
              </Link>
            </li>
            <li>
              <Link href="/info/seller-support" className="hover:text-primary hover:underline transition-colors">
                Seller Support
              </Link>
            </li>
            <li>
              <Link href="/info/commission-structure" className="hover:text-primary hover:underline transition-colors">
                Commission Structure
              </Link>
            </li>
            <li>
              <Link href="/info/seller-policies" className="hover:text-primary hover:underline transition-colors">
                Seller Policies
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">Payment &amp; Shipping</h4>
          <ul className="space-y-2 text-sm text-gray-300">
            <li>
              <Link href="/info/payment-methods" className="hover:text-primary hover:underline transition-colors">
                Payment Methods
              </Link>
            </li>
            <li>
              <Link href="/info/shipping-rates-&-policies" className="hover:text-primary hover:underline transition-colors">
                Shipping Rates &amp; Policies
              </Link>
            </li>
            <li>
              <Link href="/info/return-&-refund-policy" className="hover:text-primary hover:underline transition-colors">
                Return &amp; Refund Policy
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-primary hover:underline transition-colors">
                Track Shipment
              </Link>
            </li>
            <li>
              <Link href="/info/delivery-information" className="hover:text-primary hover:underline transition-colors">
                Delivery Information
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-base font-semibold">Connect With Us</h4>
          <div className="mb-5 flex flex-wrap gap-2.5 sm:gap-3">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary hover:scale-105" aria-label="Facebook"><i className="fa-brands fa-facebook-f" /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary hover:scale-105" aria-label="Instagram"><i className="fa-brands fa-instagram" /></a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary hover:scale-105" aria-label="Twitter"><i className="fa-brands fa-twitter" /></a>
            <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary hover:scale-105" aria-label="LinkedIn"><i className="fa-brands fa-linkedin-in" /></a>
            <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 items-center justify-center rounded-full bg-dark-tertiary transition-all hover:bg-primary hover:scale-105" aria-label="Youtube"><i className="fa-brands fa-youtube" /></a>
          </div>

          <div className="mb-4">
            <h5 className="text-sm font-semibold mb-2">Newsletter Signup</h5>
            {status === "success" ? (
              <div className="text-sm text-emerald-400 font-medium py-2 flex items-center gap-1.5 animate-fadeIn">
                <i className="fa-solid fa-circle-check text-base animate-bounce" />
                <span>Subscribed successfully!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col gap-2 sm:flex-row sm:gap-0">
                <input
                  type="email"
                  placeholder="Your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={status === "loading"}
                  className="w-full flex-1 px-3 py-2 bg-dark-tertiary text-white rounded-md sm:rounded-l-md sm:rounded-r-none focus:outline-none text-sm border border-transparent focus:border-primary/50 transition-all disabled:opacity-50"
                  aria-label="Newsletter email"
                  required
                />
                <button
                  type="submit"
                  disabled={status === "loading"}
                  className="w-full sm:w-auto bg-primary hover:bg-primary-dark px-4 py-2 rounded-md sm:rounded-r-md sm:rounded-l-none transition-all flex items-center justify-center disabled:opacity-50 min-w-[48px] shrink-0 cursor-pointer"
                  aria-label="Subscribe newsletter"
                >
                  {status === "loading" ? (
                    <i className="fa-solid fa-spinner animate-spin text-sm" />
                  ) : (
                    <i className="fa-solid fa-paper-plane text-sm" />
                  )}
                </button>
              </form>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            <a href="https://play.google.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-all hover:scale-[1.02]" aria-label="Google Play badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg" alt="Get it on Google Play" width={135} height={40} className="h-10 w-auto" unoptimized />
            </a>
            <a href="https://apps.apple.com" target="_blank" rel="noopener noreferrer" className="hover:opacity-80 transition-all hover:scale-[1.02]" aria-label="App Store badge">
              <Image src="https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg" alt="Download on the App Store" width={120} height={40} className="h-10 w-auto" unoptimized />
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
