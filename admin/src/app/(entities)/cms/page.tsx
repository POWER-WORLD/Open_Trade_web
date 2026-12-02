"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Accessibility,
  AlertCircle,
  BookOpen,
  Briefcase,
  CheckCircle,
  Cookie,
  Copyright,
  CreditCard,
  Edit2,
  Eye,
  FileText,
  GraduationCap,
  Headphones,
  Info,
  Layers,
  Lock,
  Network,
  Newspaper,
  Package,
  Percent,
  RefreshCw,
  RotateCcw,
  Save,
  Scale,
  Search,
  Shield,
  Store,
  TrendingUp,
  Truck,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { adminFetchJson } from "@/lib/adminClient";

interface CmsPage {
  key: string;
  title: string;
  content: string;
  updatedAt?: string;
}

interface CmsPagesResponse {
  pages?: CmsPage[];
  users?: CmsPage[];
  error?: string;
}

interface CmsPageMeta {
  key: string;
  title: string;
  group: "Get to Know Us" | "For Sellers" | "Payment & Shipping" | "Legal";
  icon: LucideIcon;
}

const DEFAULT_PAGES_META: CmsPageMeta[] = [
  { key: "about-us", title: "About Us", group: "Get to Know Us", icon: Info },
  { key: "careers", title: "Careers", group: "Get to Know Us", icon: Briefcase },
  { key: "press-releases", title: "Press Releases", group: "Get to Know Us", icon: Newspaper },
  { key: "company-blog", title: "Company Blog", group: "Get to Know Us", icon: BookOpen },
  { key: "investor-relations", title: "Investor Relations", group: "Get to Know Us", icon: TrendingUp },
  { key: "sell-on-shophub", title: "Sell on ShopHub", group: "For Sellers", icon: Store },
  { key: "seller-resources-&-training", title: "Seller Resources & Training", group: "For Sellers", icon: GraduationCap },
  { key: "seller-support", title: "Seller Support", group: "For Sellers", icon: Headphones },
  { key: "commission-structure", title: "Commission Structure", group: "For Sellers", icon: Percent },
  { key: "seller-policies", title: "Seller Policies", group: "For Sellers", icon: Shield },
  { key: "payment-methods", title: "Payment Methods", group: "Payment & Shipping", icon: CreditCard },
  { key: "shipping-rates-&-policies", title: "Shipping Rates & Policies", group: "Payment & Shipping", icon: Truck },
  { key: "return-&-refund-policy", title: "Return & Refund Policy", group: "Payment & Shipping", icon: RotateCcw },
  { key: "delivery-information", title: "Delivery Information", group: "Payment & Shipping", icon: Package },
  { key: "terms-of-service", title: "Terms of Service", group: "Legal", icon: Scale },
  { key: "privacy-policy", title: "Privacy Policy", group: "Legal", icon: Lock },
  { key: "cookie-policy", title: "Cookie Policy", group: "Legal", icon: Cookie },
  { key: "intellectual-property", title: "Intellectual Property", group: "Legal", icon: Copyright },
  { key: "accessibility", title: "Accessibility", group: "Legal", icon: Accessibility },
  { key: "sitemap", title: "Sitemap", group: "Legal", icon: Network },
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

function extractCmsPages(payload: CmsPagesResponse | CmsPage[] | null): CmsPage[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.pages)) {
    return payload.pages;
  }
  if (payload && Array.isArray(payload.users)) {
    return payload.users;
  }
  return [];
}

function resolveEditorState(list: CmsPage[], key: string): { title: string; content: string } {
  const activePage = list.find((p) => p.key === key);
  if (activePage) {
    return { title: activePage.title, content: activePage.content };
  }
  const meta = DEFAULT_PAGES_META.find((m) => m.key === key);
  return { title: meta?.title || "", content: "" };
}

export default function AdminCmsPage() {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("about-us");
  const [editorTitle, setEditorTitle] = useState("");
  const [editorContent, setEditorContent] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const selectedKeyRef = useRef(selectedKey);

  useEffect(() => {
    selectedKeyRef.current = selectedKey;
  }, [selectedKey]);

  const fetchAndSyncPages = useCallback(async (showLoading = true, bypassCache = false, signal?: AbortSignal) => {
    if (showLoading) setIsLoading(true);
    setError("");
    try {
      const payload = await adminFetchJson<CmsPagesResponse | CmsPage[]>("/api/admin/cms/pages", {
        bypassCache,
        signal,
      });

      if (signal?.aborted) return;

      const loadedList = extractCmsPages(payload);
      setPages(loadedList);

      const resolved = resolveEditorState(loadedList, selectedKeyRef.current);
      setEditorTitle(resolved.title);
      setEditorContent(resolved.content);
    } catch (err: unknown) {
      if (signal?.aborted) return;
      setError(err instanceof Error ? err.message : "Failed to connect to backend server.");
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialPages() {
      try {
        const payload = await adminFetchJson<CmsPagesResponse | CmsPage[]>("/api/admin/cms/pages", {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const loadedList = extractCmsPages(payload);
        setPages(loadedList);
        const resolved = resolveEditorState(loadedList, selectedKeyRef.current);
        setEditorTitle(resolved.title);
        setEditorContent(resolved.content);
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : "Failed to connect to backend server.");
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialPages();
    return () => controller.abort();
  }, []);

  const handleSelectPage = (key: string) => {
    setSelectedKey(key);
    selectedKeyRef.current = key;
    const resolved = resolveEditorState(pages, key);
    setEditorTitle(resolved.title);
    setEditorContent(resolved.content);
    setViewMode("edit");
    setSuccessMsg("");
    setError("");
  };

  const handleSeedAll = async () => {
    setSeeding(true);
    setError("");
    setSuccessMsg("");
    try {
      const missingPages = DEFAULT_PAGES_META.filter(
        (meta) => !pages.some((p) => p.key === meta.key && p.content.trim().length > 0)
      );

      await Promise.all(
        missingPages.map((meta) =>
          adminFetchJson(`/api/admin/cms/pages/${encodeURIComponent(meta.key)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: meta.title,
              content: getSeedContent(meta.key, meta.title),
            }),
          })
        )
      );

      setSuccessMsg(`Seeded ${missingPages.length} pages successfully!`);
      await fetchAndSyncPages(false, true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      setError(`Error seeding default pages: ${msg}`);
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async () => {
    if (!editorTitle.trim() || !editorContent.trim()) {
      setError("Title and Content cannot be empty.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccessMsg("");

    try {
      await adminFetchJson(`/api/admin/cms/pages/${encodeURIComponent(selectedKey)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle,
          content: editorContent,
        }),
      });

      setSuccessMsg(`"${editorTitle}" updated successfully!`);
      setTimeout(() => setSuccessMsg(""), 3500);
      await fetchAndSyncPages(false, true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save data.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetToDefault = () => {
    const meta = DEFAULT_PAGES_META.find((p) => p.key === selectedKey);
    if (meta) {
      setEditorTitle(meta.title);
      setEditorContent(getSeedContent(meta.key, meta.title));
      setSuccessMsg("Editor loaded with default template contents. Click 'Save' to apply.");
    }
  };

  const filteredMeta = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return DEFAULT_PAGES_META.filter(
      (p) =>
        p.title.toLowerCase().includes(term) ||
        p.key.toLowerCase().includes(term) ||
        p.group.toLowerCase().includes(term)
    );
  }, [searchTerm]);

  return (
    <div className="space-y-6">
      <SectionHeader
        breadcrumbs={[{ label: "Content Management" }]}
        icon={FileText}
        title="Footer Pages & CMS"
        subtitle="Publish, edit, and organize content pages dynamically rendered on the buyer frontend."
        actions={
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => void handleSeedAll()}
              disabled={seeding || isLoading}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:opacity-50 cursor-pointer"
            >
              {seeding ? <RefreshCw className="h-4 w-4 animate-spin text-zinc-700" /> : <Layers className="h-4 w-4" />}
              {seeding ? "Seeding..." : "Seed Default Templates"}
            </button>
            <button
              onClick={() => void fetchAndSyncPages(true, true)}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-zinc-700 shadow-xs transition-colors hover:bg-zinc-50 hover:text-zinc-900 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        }
      />

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-zinc-900">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-zinc-900" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-3 text-sm text-white">
          <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-white" />
          <p className="leading-relaxed font-medium">{successMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Navigation Sidebar */}
        <div className="flex flex-col rounded-xl border border-zinc-200 bg-white overflow-hidden h-[700px] shadow-sm">
          <div className="p-4 border-b border-zinc-200 bg-zinc-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search CMS pages..."
                className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-9 pr-4 text-xs sm:text-sm text-zinc-900 shadow-sm focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 placeholder:text-zinc-400"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            {(["Get to Know Us", "For Sellers", "Payment & Shipping", "Legal"] as const).map((grp) => {
              const grpItems = filteredMeta.filter((item) => item.group === grp);
              if (grpItems.length === 0) return null;

              return (
                <div key={grp} className="space-y-1">
                  <h4 className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                    {grp}
                  </h4>
                  <div className="space-y-0.5">
                    {grpItems.map((meta) => {
                      const isActive = selectedKey === meta.key;
                      const hasData = pages.some((p) => p.key === meta.key && p.content.trim().length > 0);
                      const IconComponent = meta.icon;

                      return (
                        <button
                          key={meta.key}
                          onClick={() => handleSelectPage(meta.key)}
                          className={`flex w-full items-center justify-between px-3 py-2 text-left rounded-lg transition-colors cursor-pointer text-xs sm:text-sm ${
                            isActive
                              ? "bg-zinc-900 text-white font-medium"
                              : "text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <IconComponent className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-zinc-300" : "text-zinc-400"}`} />
                            <span className="truncate">{meta.title}</span>
                          </div>
                          {hasData && (
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded font-bold border uppercase tracking-wider ${
                                isActive
                                  ? "bg-white/20 border-white/30 text-white"
                                  : "bg-zinc-100 border-zinc-200 text-zinc-700"
                              }`}
                            >
                              Live
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Editor & Preview Workspace */}
        <div className="lg:col-span-2 flex flex-col rounded-xl border border-zinc-200 bg-white overflow-hidden h-[700px] shadow-sm">
          {/* Header Workspace Options */}
          <div className="flex items-center justify-between border-b border-zinc-200 bg-zinc-50/75 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex rounded-md bg-zinc-100 border border-zinc-200 px-2 py-1 text-zinc-800 text-xs font-semibold font-mono">
                /{selectedKey}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-zinc-200 bg-zinc-100 p-0.5">
                <button
                  onClick={() => setViewMode("edit")}
                  className={`flex items-center gap-1 px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                    viewMode === "edit" ? "bg-zinc-900 text-white shadow-sm font-medium" : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <Edit2 className="h-3 w-3" />
                  Editor
                </button>
                <button
                  onClick={() => setViewMode("preview")}
                  className={`flex items-center gap-1 px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                    viewMode === "preview" ? "bg-zinc-900 text-white shadow-sm font-medium" : "text-zinc-600 hover:text-zinc-900"
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Preview
                </button>
              </div>

              <button
                onClick={handleResetToDefault}
                className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-700 shadow-sm transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
                title="Reset editor to standard defaults"
              >
                <RotateCcw className="h-3 w-3" />
                Reset template
              </button>

              <button
                onClick={() => void handleSave()}
                disabled={isSaving || isLoading}
                className="flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition-colors hover:bg-black disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Page
              </button>
            </div>
          </div>

          {/* Body Workspace */}
          <div className="flex-1 overflow-hidden relative">
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-sm z-30">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="h-6 w-6 text-zinc-700 animate-spin" />
                  <span className="text-zinc-500 text-sm">Loading page metadata...</span>
                </div>
              </div>
            ) : null}

            {viewMode === "edit" ? (
              <div className="flex flex-col h-full p-4 space-y-4">
                <div className="space-y-1">
                  <label htmlFor="page-title-input" className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                    Page Title
                  </label>
                  <input
                    id="page-title-input"
                    type="text"
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    placeholder="Enter visual page title"
                    className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 font-semibold"
                  />
                </div>

                <div className="flex-1 flex flex-col space-y-1 min-h-0">
                  <label htmlFor="page-content-input" className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex justify-between">
                    <span>Page Content (Markdown Enabled)</span>
                    <span className="text-[10px] text-zinc-400 lowercase">
                      {editorContent.split(/\s+/).filter(Boolean).length} words / {editorContent.length} chars
                    </span>
                  </label>
                  <textarea
                    id="page-content-input"
                    value={editorContent}
                    onChange={(e) => setEditorContent(e.target.value)}
                    placeholder="# Write your page Markdown headers and content here..."
                    className="w-full flex-1 rounded-lg border border-zinc-200 bg-white p-4 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 font-mono leading-relaxed resize-none overflow-y-auto"
                  />
                </div>
              </div>
            ) : (
              <div className="h-full overflow-y-auto p-6 bg-zinc-50 text-zinc-900">
                <div className="max-w-2xl mx-auto space-y-6">
                  {/* Live Page Preview Canvas */}
                  <div className="border-b border-zinc-200 pb-4">
                    <span className="inline-flex rounded border border-zinc-900 bg-zinc-900 px-2.5 py-0.5 text-[10px] font-semibold text-white uppercase tracking-wider mb-3">
                      Live Preview
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 tracking-tight">{editorTitle || "Untitled Page"}</h1>
                    <p className="text-xs text-zinc-500 mt-2 font-mono">
                      Path: /info/{selectedKey} • Last updated: Just now
                    </p>
                  </div>

                  <div className="text-zinc-800 leading-relaxed text-sm sm:text-base space-y-4">
                    {editorContent ? (
                      editorContent.split("\n\n").map((block, idx) => {
                        const trimmed = block.trim();
                        if (trimmed.startsWith("# ")) {
                          return <h1 key={idx} className="text-xl sm:text-2xl font-bold text-zinc-900 pt-2 border-b border-zinc-200 pb-1">{trimmed.substring(2)}</h1>;
                        }
                        if (trimmed.startsWith("## ")) {
                          return <h2 key={idx} className="text-lg sm:text-xl font-bold text-zinc-900 pt-2">{trimmed.substring(3)}</h2>;
                        }
                        if (trimmed.startsWith("### ")) {
                          return <h3 key={idx} className="text-base sm:text-lg font-bold text-zinc-900 pt-1">{trimmed.substring(4)}</h3>;
                        }
                        if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
                          return (
                            <ul key={idx} className="list-disc pl-5 space-y-1.5">
                              {trimmed.split("\n").map((li, lIdx) => (
                                <li key={lIdx}>{li.substring(2)}</li>
                              ))}
                            </ul>
                          );
                        }
                        if (trimmed.startsWith("1. ") || /^\d+\.\s/.test(trimmed)) {
                          return (
                            <ol key={idx} className="list-decimal pl-5 space-y-1.5">
                              {trimmed.split("\n").map((li, lIdx) => (
                                <li key={lIdx}>{li.replace(/^\d+\.\s+/, "")}</li>
                              ))}
                            </ol>
                          );
                        }
                        return (
                          <p key={idx} className="whitespace-pre-line leading-relaxed">
                            {trimmed}
                          </p>
                        );
                      })
                    ) : (
                      <div className="flex flex-col items-center py-10 text-center text-zinc-400 gap-2">
                        <AlertCircle className="h-10 w-10 text-zinc-300" />
                        <p>No content written for this page yet.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
