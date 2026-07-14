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
  "seller-support",
  "commission-structure",
  "seller-policies",
  "payment-methods",
  "shipping-rates-&-policies",
  "return-&-refund-policy",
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
};

const getSeedContent = (key: string, title: string) => {
  if (SEED_TEMPLATES[key]) {
    return SEED_TEMPLATES[key].content;
  }
  return `# ${title}\n\nThis page is currently under development. Detailed policies and terms for **${title}** will be published soon by the ShopHub administration team.\n\nFor urgent inquiries, please contact our support desk.`;
};

async function getPageData(key: string): Promise<CmsPage> {
  const backendUrl = process.env.BUYER_BACKEND_URL || "http://localhost:5002";
  const apiEndpoint = `${backendUrl.replace(/\/+$/, "")}/api/cms/pages/${key}`;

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
  const { key } = await params;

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
        return <ContactSupportLayout page={page} />;
      case "shipping-rates-&-policies":
      case "delivery-information":
        return <ShippingLayout page={page} />;
      default:
        return <StandardPolicyLayout page={page} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {/* Header Banner */}
      <div className="relative overflow-hidden bg-dark-bg py-12 text-white border-b border-gray-800">
        <div className="absolute -right-16 -top-16 h-36 w-36 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute -left-16 -bottom-16 h-36 w-36 rounded-full bg-primary/5 blur-3xl" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="flex items-center space-x-2 text-xs sm:text-sm text-gray-400 mb-4">
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <i className="fa-solid fa-chevron-right text-[10px] text-gray-500 animate-pulse" />
            <span className="text-gray-300">Information</span>
            <i className="fa-solid fa-chevron-right text-[10px] text-gray-500 animate-pulse" />
            <span className="text-primary font-medium">{page.title}</span>
          </div>

          <h1 className="text-3xl font-extrabold text-white tracking-tight sm:text-4xl">
            {page.title}
          </h1>
          <p className="mt-2 text-sm text-gray-400 flex items-center gap-1.5">
            <i className="fa-solid fa-clock text-xs text-gray-500" />
            Last updated: {formattedDate}
          </p>
        </div>
      </div>

      {/* Main Body Layout */}
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="w-full">{renderLayout()}</div>

        {/* Home Navigation button */}
        <div className="mt-12 flex items-center justify-start border-t border-slate-200 pt-6">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-dark transition-colors"
          >
            <i className="fa-solid fa-arrow-left text-[10px]" />
            Back to Shopping Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
