import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AboutUsLayout,
  CareersLayout,
  ContactSupportLayout,
  ShippingLayout,
  StandardPolicyLayout,
} from "@/components/layout/footer/CmsLayouts";

interface CmsPage {
  key: string;
  title: string;
  content: string;
  updatedAt?: string;
}

const ALLOWED_KEYS = [
  "about-us",
  "careers",
  "press-releases",
  "company-blog",
  "investor-relations",
  "sell-on-shophub",
  "seller-resources-&-training",
  "seller-resources-and-training",
  "seller-support",
  "customer-service",
  "help-faqs",
  "commission-structure",
  "seller-policies",
  "payment-methods",
  "shipping-rates-&-policies",
  "shipping-rates-and-policies",
  "return-&-refund-policy",
  "return-and-refund-policy",
  "delivery-information",
  "terms-of-service",
  "privacy-policy",
  "cookie-policy",
  "intellectual-property",
  "accessibility",
  "sitemap",
];

const SEED_TEMPLATES: Record<string, { title: string; content: string }> = {
  "about-us": {
    title: "About ShopHub",
    content: `# About ShopHub

ShopHub is the next-generation global e-commerce marketplace platform, built to enable seamless transactions between shoppers, independent businesses, and localized service operators.

## Our Vision
We believe in local economic empowerment. By giving merchants and service providers advanced CRM, fulfillment tracking, and cataloging utilities, we level the playing field against corporate giants.

## Key Pillars
* **Trust & Transparency**: Certified reviews, verified delivery paths, and audited listings.
* **Economic Speed**: Low commission tiers and express seller settlements.
* **Unified Scope**: Integrating both material products and physical services in a single cart experience.`
  },
  "careers": {
    title: "Careers & Open Roles",
    content: `# Careers at ShopHub

We are a remote-first, high-growth engineering, product, and operations team building the infrastructure of global digital trade. Join our mission!

## Work Culture
* **Autonomy**: High trust, asynchronous operations, and focus on clean execution.
* **Modern Stack**: Building with Next.js, Turbo, Prisma, Postgres, and scalable WebSockets.
* **Growth**: Educational allowances and quarterly team gatherings.

## Current Open Positions
1. **Senior Frontend Architect** (Next.js / TypeScript / Turbopack)
2. **Staff Database Engineer** (PostgreSQL / Query Optimizations)
3. **Product UX Designer** (E-commerce / Interactive Data Visualizations)`
  },
  "sell-on-shophub": {
    title: "Sell on ShopHub",
    content: `# Sell on ShopHub: Open Your Store Today

Reach millions of active buyers worldwide. ShopHub provides a complete e-commerce operating system for your business.

## Why Sell With Us?
* **Low Fee Structure**: Fixed 4.5% commission on successfully completed orders. No registration fees.
* **Advanced Merchant Dashboard**: Track daily metrics, manage warehouse inventory, and download financial ledgers.
* **Express Delivery Integration**: Automatically book courier pick-ups through ShopHub's delivery partner network.

## How to Get Started
1. Click the **Seller Registration** link in the footer.
2. Complete your merchant identification profile.
3. Upload your product catalog or set up service package listings.`
  },
  "customer-service": {
    title: "Customer Service & Support",
    content: `# Customer Service & Support

At ShopHub, our dedicated customer service team is available around the clock to assist you with orders, delivery tracking, refunds, and account questions.

## Contact Options
* **Priority Help Desk**: Submit a inquiry ticket using the form on this page for expedited assistance.
* **Support Email**: support@shophub.com
* **Response Time**: Guaranteed response within 2 hours during active shifts.`
  },
  "help-faqs": {
    title: "Help & Frequently Asked Questions",
    content: `# Help & Frequently Asked Questions (FAQs)

Find fast answers to commonly asked questions regarding shopping, order management, payments, and returns on ShopHub.

## Frequently Asked Questions

### How do I track my order?
Navigate to **Your Orders** or **Track Orders** from the footer to view live dispatch status and tracking numbers.

### What is the return policy?
We offer a 30-day money-back guarantee on eligible products. Review our **Return & Refund Policy** for details on initiating returns.

### How do I contact seller support?
Sellers can access dedicated merchant resources via **Seller Support** or open a ticket through the help desk.`
  },
};

const getSeedContent = (key: string, title: string) => {
  if (SEED_TEMPLATES[key]) {
    return SEED_TEMPLATES[key].content;
  }
  return `# ${title}\n\nThis page is currently under active management. Detailed policies and terms for **${title}** are updated regularly by the ShopHub administration team.\n\nFor urgent inquiries, please contact our support desk.`;
};

async function getPageData(key: string): Promise<CmsPage> {
  const backendUrl = process.env.BUYER_BACKEND_URL || "http://localhost:5002";
  const apiEndpoint = `${backendUrl.replace(/\/+$/, "")}/api/cms/pages/${encodeURIComponent(key)}`;

  try {
    const res = await fetch(apiEndpoint, {
      cache: "no-store",
    });

    if (res.ok) {
      const payload = await res.json();
      if (payload?.success && payload?.data) {
        return payload.data;
      }
    }
  } catch (err) {
    console.error(`[CMS Fetch Error] Failed to fetch CMS page key '${key}':`, err);
  }

  // Fallback to seeded content if API call fails or doesn't exist
  const humanTitle = key
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    key,
    title: humanTitle,
    content: getSeedContent(key, humanTitle),
    updatedAt: new Date().toISOString(),
  };
}

export default async function InfoPage({ params }: { params: Promise<{ key: string }> }) {
  const rawParams = await params;
  const key = decodeURIComponent(rawParams.key || "");

  if (!ALLOWED_KEYS.includes(key)) {
    notFound();
  }

  const page = await getPageData(key);

  const formattedDate = page.updatedAt
    ? new Date(page.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Recently";

  // Match the custom template layouts based on key
  const renderLayout = () => {
    switch (key) {
      case "about-us":
        return <AboutUsLayout page={page} />;
      case "careers":
        return <CareersLayout page={page} />;
      case "seller-support":
      case "customer-service":
        return <ContactSupportLayout page={page} />;
      case "shipping-rates-&-policies":
      case "shipping-rates-and-policies":
      case "delivery-information":
        return <ShippingLayout page={page} />;
      default:
        return <StandardPolicyLayout page={page} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900 pb-20">
      {/* Header Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-dark-bg via-[#1b2430] to-dark-bg py-14 sm:py-16 text-white border-b border-slate-800 shadow-lg">
        {/* Glow Effects */}
        <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-primary/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 h-56 w-56 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-400 mb-4 bg-white/5 w-fit px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
            <Link href="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <i className="fa-solid fa-house text-[10px]" />
              <span>Home</span>
            </Link>
            <i className="fa-solid fa-chevron-right text-[9px] text-gray-500" />
            <span className="text-gray-300">Information</span>
            <i className="fa-solid fa-chevron-right text-[9px] text-gray-500" />
            <span className="text-primary font-semibold">{page.title}</span>
          </div>

          <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl lg:text-5xl">
            {page.title}
          </h1>
          <p className="mt-3 text-xs sm:text-sm text-gray-400 flex items-center gap-2">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Official Policy & Info • Last updated: {formattedDate}</span>
          </p>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full">{renderLayout()}</div>

        {/* Back Button */}
        <div className="mt-14 flex items-center justify-start border-t border-slate-200/80 pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-800 shadow-sm transition hover:border-slate-300 hover:text-primary hover:shadow-md active:scale-95"
          >
            <i className="fa-solid fa-arrow-left text-[11px]" />
            <span>Return to Shopping Homepage</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
