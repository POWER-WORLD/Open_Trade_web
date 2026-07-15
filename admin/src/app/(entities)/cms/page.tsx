"use client";

import { useState, useEffect } from "react";
import { FileText, Save, Eye, Edit2, RotateCcw, AlertCircle, CheckCircle, Search, RefreshCw, Layers } from "lucide-react";

interface CmsPage {
  key: string;
  title: string;
  content: string;
  updatedAt?: string;
}

const DEFAULT_PAGES_META = [
  { key: "about-us", title: "About Us", group: "Get to Know Us", icon: "fa-solid fa-circle-info" },
  { key: "careers", title: "Careers", group: "Get to Know Us", icon: "fa-solid fa-briefcase" },
  { key: "press-releases", title: "Press Releases", group: "Get to Know Us", icon: "fa-solid fa-newspaper" },
  { key: "company-blog", title: "Company Blog", group: "Get to Know Us", icon: "fa-solid fa-blog" },
  { key: "investor-relations", title: "Investor Relations", group: "Get to Know Us", icon: "fa-solid fa-chart-line" },
  { key: "sell-on-shophub", title: "Sell on ShopHub", group: "For Sellers", icon: "fa-solid fa-shop" },
  { key: "seller-resources-&-training", title: "Seller Resources & Training", group: "For Sellers", icon: "fa-solid fa-graduation-cap" },
  { key: "seller-support", title: "Seller Support", group: "For Sellers", icon: "fa-solid fa-headset" },
  { key: "commission-structure", title: "Commission Structure", group: "For Sellers", icon: "fa-solid fa-percent" },
  { key: "seller-policies", title: "Seller Policies", group: "For Sellers", icon: "fa-solid fa-shield-halved" },
  { key: "payment-methods", title: "Payment Methods", group: "Payment & Shipping", icon: "fa-solid fa-credit-card" },
  { key: "shipping-rates-&-policies", title: "Shipping Rates & Policies", group: "Payment & Shipping", icon: "fa-solid fa-truck" },
  { key: "return-&-refund-policy", title: "Return & Refund Policy", group: "Payment & Shipping", icon: "fa-solid fa-rotate-left" },
  { key: "delivery-information", title: "Delivery Information", group: "Payment & Shipping", icon: "fa-solid fa-box" },
  { key: "terms-of-service", title: "Terms of Service", group: "Legal", icon: "fa-solid fa-gavel" },
  { key: "privacy-policy", title: "Privacy Policy", group: "Legal", icon: "fa-solid fa-user-lock" },
  { key: "cookie-policy", title: "Cookie Policy", group: "Legal", icon: "fa-solid fa-cookie-bite" },
  { key: "intellectual-property", title: "Intellectual Property", group: "Legal", icon: "fa-solid fa-copyright" },
  { key: "accessibility", title: "Accessibility", group: "Legal", icon: "fa-solid fa-universal-access" },
  { key: "sitemap", title: "Sitemap", group: "Legal", icon: "fa-solid fa-sitemap" },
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

  // Load all pages
  const loadPages = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/cms/pages", { cache: "no-store" });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to load pages.");
      }

      // Payload structure contains { users: [...], count: X } due to admin proxy format
      const loadedList = Array.isArray(payload?.users) ? payload.users : [];
      setPages(loadedList);

      // Auto-load selected page details
      const activePage = loadedList.find((p: any) => p.key === selectedKey);
      if (activePage) {
        setEditorTitle(activePage.title);
        setEditorContent(activePage.content);
      } else {
        const meta = DEFAULT_PAGES_META.find(m => m.key === selectedKey);
        setEditorTitle(meta?.title || "");
        setEditorContent("");
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect to backend server.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadPages();
  }, [selectedKey]);

  // Handle page select
  const handleSelectPage = (key: string) => {
    setSelectedKey(key);
    setViewMode("edit");
    setSuccessMsg("");
    setError("");
  };

  // Seed DB with defaults
  const handleSeedAll = async () => {
    setSeeding(true);
    setError("");
    setSuccessMsg("");
    try {
      let count = 0;
      for (const meta of DEFAULT_PAGES_META) {
        // Only seed if not already present
        const alreadyExists = pages.some(p => p.key === meta.key && p.content.trim().length > 0);
        if (!alreadyExists) {
          const payload = {
            title: meta.title,
            content: getSeedContent(meta.key, meta.title)
          };
          await fetch(`/api/admin/cms/pages/${meta.key}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          count++;
        }
      }
      setSuccessMsg(`Seeded ${count} pages successfully!`);
      await loadPages(false);
    } catch (err: any) {
      setError("Error seeding default pages: " + err.message);
    } finally {
      setSeeding(false);
    }
  };

  // Save current page
  const handleSave = async () => {
    if (!editorTitle.trim() || !editorContent.trim()) {
      setError("Title and Content cannot be empty.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccessMsg("");

    try {
      const response = await fetch(`/api/admin/cms/pages/${selectedKey}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editorTitle,
          content: editorContent
        })
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to save CMS page.");
      }

      setSuccessMsg(`"${editorTitle}" updated successfully!`);
      
      // Auto clear alert
      setTimeout(() => setSuccessMsg(""), 3500);
      
      await loadPages(false);
    } catch (err: any) {
      setError(err.message || "Failed to save data.");
    } finally {
      setIsSaving(false);
    }
  };

  // Reset current selection
  const handleResetToDefault = () => {
    const meta = DEFAULT_PAGES_META.find(p => p.key === selectedKey);
    if (meta) {
      setEditorTitle(meta.title);
      setEditorContent(getSeedContent(meta.key, meta.title));
      setSuccessMsg("Editor loaded with default template contents. Click 'Save' to apply.");
    }
  };

  // Filter pages lists
  const filteredMeta = DEFAULT_PAGES_META.filter(p => {
    const term = searchTerm.toLowerCase();
    return p.title.toLowerCase().includes(term) || p.key.toLowerCase().includes(term) || p.group.toLowerCase().includes(term);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="text-indigo-400 h-7 w-7" />
            Footer Pages &amp; CMS
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Publish, edit, and organize content pages dynamically rendered on the buyer frontend.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleSeedAll}
            disabled={seeding || isLoading}
            className="flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-4 py-2 text-sm text-indigo-300 transition-all hover:bg-indigo-500/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {seeding ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Layers className="h-4 w-4" />}
            {seeding ? "Seeding..." : "Seed Default Templates"}
          </button>
          <button
            onClick={() => void loadPages()}
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg border border-slate-700 bg-[#1e293b] px-4 py-2 text-sm text-slate-300 transition-all hover:bg-slate-800 active:scale-[0.98] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200 animate-fadeIn">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200 animate-fadeIn">
          <CheckCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <p className="leading-relaxed">{successMsg}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* Navigation Sidebar */}
        <div className="flex flex-col rounded-2xl border border-slate-800 bg-[#1e293b] overflow-hidden h-[700px] shadow-xl">
          <div className="p-4 border-b border-slate-800">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search CMS pages..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-4 text-xs sm:text-sm text-slate-200 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-3 scrollbar-thin">
            {["Get to Know Us", "For Sellers", "Payment & Shipping", "Legal"].map((grp) => {
              const grpItems = filteredMeta.filter(item => item.group === grp);
              if (grpItems.length === 0) return null;

              return (
                <div key={grp} className="space-y-1">
                  <h4 className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    {grp}
                  </h4>
                  <div className="space-y-0.5">
                    {grpItems.map((meta) => {
                      const isActive = selectedKey === meta.key;
                      const hasData = pages.some(p => p.key === meta.key && p.content.trim().length > 0);

                      return (
                        <button
                          key={meta.key}
                          onClick={() => handleSelectPage(meta.key)}
                          className={`flex w-full items-center justify-between px-3 py-2 text-left rounded-lg transition-all cursor-pointer ${
                            isActive
                              ? "bg-indigo-600 text-white font-medium shadow-md shadow-indigo-600/10"
                              : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-xs shrink-0 text-slate-500">
                              <i className={meta.icon} />
                            </span>
                            <span className="text-xs sm:text-sm truncate">{meta.title}</span>
                          </div>
                          {hasData && (
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold border ${
                              isActive 
                                ? "bg-white/20 border-white/20 text-white" 
                                : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            }`}>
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
        <div className="lg:col-span-2 flex flex-col rounded-2xl border border-slate-800 bg-[#1e293b] overflow-hidden h-[700px] shadow-xl">
          
          {/* Header Workspace Options */}
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/40 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex rounded-lg bg-indigo-500/15 p-1.5 text-indigo-400 text-xs font-bold font-mono">
                /{selectedKey}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5">
                <button
                  onClick={() => setViewMode("edit")}
                  className={`flex items-center gap-1 px-3 py-1 text-xs rounded-md transition-all cursor-pointer ${
                    viewMode === "edit" ? "bg-indigo-500 text-white shadow-sm font-medium" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Edit2 className="h-3 w-3" />
                  Editor
                </button>
                <button
                  onClick={() => setViewMode("preview")}
                  className={`flex items-center gap-1 px-3 py-1 text-xs rounded-md transition-all cursor-pointer ${
                    viewMode === "preview" ? "bg-indigo-500 text-white shadow-sm font-medium" : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Preview
                </button>
              </div>

              <button
                onClick={handleResetToDefault}
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-[#1e293b] px-3 py-1 text-xs text-slate-300 transition-colors hover:bg-slate-800 cursor-pointer"
                title="Reset editor to standard defaults"
              >
                <RotateCcw className="h-3 w-3" />
                Reset template
              </button>

              <button
                onClick={handleSave}
                disabled={isSaving || isLoading}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white transition-all hover:bg-indigo-500 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-md shadow-indigo-600/10"
              >
                {isSaving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Page
              </button>
            </div>
          </div>

          {/* Body Workspace */}
          <div className="flex-1 overflow-hidden relative">
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900/10 backdrop-blur-sm z-30">
                <div className="flex flex-col items-center gap-2">
                  <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin" />
                  <span className="text-slate-400 text-sm">Loading page metadata...</span>
                </div>
              </div>
            ) : null}

            {viewMode === "edit" ? (
              <div className="flex flex-col h-full p-4 space-y-4">
                <div className="space-y-1">
                  <label htmlFor="page-title-input" className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Page Title
                  </label>
                  <input
                    id="page-title-input"
                    type="text"
                    value={editorTitle}
                    onChange={(e) => setEditorTitle(e.target.value)}
                    placeholder="Enter visual page title"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-semibold"
                  />
                </div>

                <div className="flex-1 flex flex-col space-y-1 min-h-0">
                  <label htmlFor="page-content-input" className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex justify-between">
                    <span>Page Content (Markdown Enabled)</span>
                    <span className="text-[10px] text-slate-500 lowercase">
                      {editorContent.split(/\s+/).filter(Boolean).length} words / {editorContent.length} chars
                    </span>
                  </label>
                  <textarea
                    id="page-content-input"
                    value={editorContent}
                    onChange={(e) => setEditorContent(e.target.value)}
                    placeholder="# Write your page Markdown headers and content here..."
                    className="w-full flex-1 rounded-xl border border-slate-700 bg-slate-950 p-4 text-xs sm:text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-all font-mono leading-relaxed resize-none scrollbar-thin overflow-y-auto"
                  />
                </div>
              </div>
            ) : (
              <div className="h-full overflow-y-auto p-6 scrollbar-thin bg-slate-950 text-slate-200">
                <div className="max-w-2xl mx-auto space-y-6">
                  {/* Mock Page Canvas */}
                  <div className="border-b border-slate-800 pb-4">
                    <span className="inline-flex rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-400 border border-indigo-500/20 mb-3 uppercase tracking-wider font-semibold">
                      Live Preview
                    </span>
                    <h1 className="text-3xl font-extrabold text-white tracking-tight">{editorTitle || "Untitled Page"}</h1>
                    <p className="text-xs text-slate-500 mt-2 font-mono">
                      Path: /info/{selectedKey} • Last updated: Just now
                    </p>
                  </div>

                  <div className="prose prose-invert max-w-none text-slate-300 leading-relaxed text-sm sm:text-base space-y-4">
                    {editorContent ? (
                      editorContent.split("\n\n").map((block, idx) => {
                        const trimmed = block.trim();
                        if (trimmed.startsWith("# ")) {
                          return <h1 key={idx} className="text-2xl font-bold text-white pt-2 border-b border-slate-800/40 pb-1">{trimmed.substring(2)}</h1>;
                        }
                        if (trimmed.startsWith("## ")) {
                          return <h2 key={idx} className="text-xl font-bold text-slate-100 pt-2">{trimmed.substring(3)}</h2>;
                        }
                        if (trimmed.startsWith("### ")) {
                          return <h3 key={idx} className="text-lg font-bold text-slate-200 pt-1">{trimmed.substring(4)}</h3>;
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
                        // Handle formatting like **text**
                        return (
                          <p key={idx} className="whitespace-pre-line leading-relaxed">
                            {trimmed}
                          </p>
                        );
                      })
                    ) : (
                      <div className="flex flex-col items-center py-10 text-center text-slate-500 gap-2">
                        <AlertCircle className="h-10 w-10 text-slate-600" />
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
