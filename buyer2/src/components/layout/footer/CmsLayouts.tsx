"use client";

import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";

import { AppIcon } from "@/components/ui/AppIcon";
import { Modal } from "@/components/ui/Modal";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SITE_CONFIG } from "@/config/site";
import type { CmsPage } from "@/types/cms";
import type { PlatformCmsMetrics } from "@/utils/cmsMetrics";
import { deriveAboutUsStatItems, fetchPlatformCmsMetrics } from "@/utils/cmsMetrics";
import { formatMoney } from "@/utils/formatters";

export interface AboutUsLayoutProps {
  page: CmsPage;
  metrics?: PlatformCmsMetrics | null;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ─── 1. ABOUT US LAYOUT ───
export const AboutUsLayout = memo(function AboutUsLayout({
  page,
  metrics: initialMetrics,
}: AboutUsLayoutProps) {
  const [fetchedMetrics, setFetchedMetrics] = useState<PlatformCmsMetrics | null>(null);
  const [isLoadingMetrics, setIsLoadingMetrics] = useState<boolean>(!initialMetrics);

  useEffect(() => {
    if (initialMetrics) {
      return;
    }

    let isMounted = true;
    async function loadMetrics() {
      try {
        const fetched = await fetchPlatformCmsMetrics();
        if (isMounted) {
          setFetchedMetrics(fetched);
          setIsLoadingMetrics(false);
        }
      } catch {
        if (isMounted) {
          setFetchedMetrics({
            activeBuyers: 0,
            verifiedMerchants: 0,
            logisticHubs: 0,
            platformRating: 0.0,
          });
          setIsLoadingMetrics(false);
        }
      }
    }

    void loadMetrics();
    return () => {
      isMounted = false;
    };
  }, [initialMetrics]);

  const platformMetrics = initialMetrics ?? fetchedMetrics;
  const resolvedLoading = initialMetrics ? false : isLoadingMetrics;

  const stats = useMemo(() => deriveAboutUsStatItems(platformMetrics), [platformMetrics]);

  const pillars = [
    {
      title: "Verified Commerce",
      subtitle: "Merchants & Stores",
      initials: "VC",
      description: "Empowering local shops and independent brands with transparent digital storefronts.",
    },
    {
      title: "Service Specialists",
      subtitle: "Local & Remote Pros",
      initials: "SS",
      description: "Connecting buyers directly with vetted service providers and freelance experts.",
    },
    {
      title: "Express Fulfillment",
      subtitle: "Integrated Logistics",
      initials: "EF",
      description: "Real-time dispatch, delivery tracking, and reliable doorstep coordination.",
    },
  ];

  return (
    <div className="space-y-12">
      <div className="rounded-3xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-8 sm:p-12 border border-amber-300 relative overflow-hidden shadow-md text-slate-950">
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-slate-950 border border-white/60 mb-4">
            Our Journey
          </span>
          <h2 className="text-3xl font-extrabold text-slate-950 sm:text-4xl tracking-tight">
            Reimagining Digital Commerce
          </h2>
          <p className="mt-4 text-base text-slate-900 leading-relaxed">
            OpenedTrade brings verified merchants, product catalogs, service providers, and delivery partners together in one unified marketplace.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4" role="region" aria-label="Platform dynamic statistics">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-2xl p-5 text-center shadow-sm hover:border-slate-300 transition-colors"
            title={stat.helperText}
          >
            <p className="text-3xl font-extrabold text-slate-800" aria-label={`${stat.value} ${stat.label}`}>
              {resolvedLoading && !platformMetrics ? (
                <span className="inline-block h-8 w-16 rounded bg-slate-200 shimmer-effect" />
              ) : (
                stat.value
              )}
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 mb-5">
          Company Overview
        </h3>
        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
          {page.content}
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Marketplace Pillars</h3>
          <p className="text-sm text-slate-500 mt-1">How OpenedTrade supports buyers, sellers, and service teams.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
              <div className="h-14 w-14 bg-gradient-to-br from-amber-400 to-orange-500 font-bold text-lg text-slate-950 flex items-center justify-center rounded-2xl shadow-sm mb-4">
                {pillar.initials}
              </div>
              <h4 className="text-base font-bold text-slate-800">{pillar.title}</h4>
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wider mt-0.5">{pillar.subtitle}</p>
              <p className="text-xs text-slate-500 mt-3 leading-relaxed">{pillar.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
});

// ─── 2. CAREERS LAYOUT ───
interface Job {
  id: string;
  title: string;
  dept: string;
  loc: string;
  type: string;
}

export const CareersLayout = memo(function CareersLayout({ page }: { page: CmsPage }) {
  const [activeJob, setActiveJob] = useState<Job | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [resume, setResume] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info" } | null>(null);
  const submitTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const nameInputId = useId();
  const emailInputId = useId();
  const resumeInputId = useId();

  useEffect(() => {
    return () => {
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
      }
    };
  }, []);

  const jobs: Job[] = [
    { id: "eng-1", title: "Senior Frontend Engineer", dept: "Engineering", loc: "Remote (India / Global)", type: "Full-Time" },
    { id: "eng-2", title: "Backend Platform Engineer", dept: "Engineering", loc: "Remote / Hybrid (India)", type: "Full-Time" },
    { id: "ops-1", title: "Logistics & Operations Coordinator", dept: "Operations", loc: "Hybrid (India)", type: "Full-Time" },
    { id: "des-1", title: "Product UI/UX Designer", dept: "Design", loc: "Remote", type: "Full-Time" },
  ];

  const handleApply = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !resume) {
      setToast({ message: "Please fill out all required fields.", variant: "error" });
      return;
    }
    setSubmitting(true);
    setToast(null);

    if (submitTimeoutRef.current) {
      clearTimeout(submitTimeoutRef.current);
    }
    submitTimeoutRef.current = setTimeout(() => {
      const storageKey = "openedtrade_job_applications";
      let existing: unknown[] = [];
      try {
        existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
      } catch {
        existing = [];
      }
      existing.push({ jobId: activeJob?.id, jobTitle: activeJob?.title, name, email, resume, date: new Date().toISOString() });
      localStorage.setItem(storageKey, JSON.stringify(existing));

      setSubmitting(false);
      setSuccess(true);
      setToast({ message: `Application submitted successfully for ${activeJob?.title}!`, variant: "success" });
      setName("");
      setEmail("");
      setResume("");
    }, 800);
  }, [activeJob?.id, activeJob?.title, email, name, resume]);

  const closeApplyModal = useCallback(() => {
    setActiveJob(null);
    setSuccess(false);
    setToast(null);
  }, []);

  return (
    <div className="space-y-12">
      <div className="rounded-3xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-8 sm:p-12 border border-amber-300 text-slate-950 relative overflow-hidden shadow-lg">
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-slate-950 border border-white/60 mb-4">
            Join Our Mission
          </span>
          <h2 className="text-3xl font-extrabold sm:text-4xl tracking-tight">
            Build the Future of Digital Commerce
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-900 leading-relaxed">
            We are hiring builders who value autonomy, clean code, and real-world marketplace impact.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Current Job Openings</h3>
          <p className="text-sm text-slate-500 mt-0.5">Explore active roles across our remote-first departments.</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between hover:border-slate-300 transition-colors gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-100 border border-slate-200/50 px-2 py-0.5 rounded-full">
                  {job.dept}
                </span>
                <h4 className="text-base font-bold text-slate-800 mt-2">{job.title}</h4>
                <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <AppIcon name="location-dot" aria-hidden="true" /> {job.loc}
                  </span>
                  <span className="flex items-center gap-1">
                    <AppIcon name="clock" aria-hidden="true" /> {job.type}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(job)}
                className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer active:scale-95 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
              >
                Apply Now
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 mb-5">
          Work Culture &amp; Benefits
        </h3>
        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
          {page.content}
        </div>
      </div>

      <Modal
        isOpen={Boolean(activeJob)}
        onClose={closeApplyModal}
        title="Apply for Position"
        description={activeJob ? `${activeJob.title} · ${activeJob.loc}` : undefined}
        maxWidthClass="max-w-md"
      >
        {success ? (
          <div className="text-center py-4">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
              <AppIcon name="check" className="text-base" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Application Submitted</h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Our hiring coordinator will review your profile and get back to you within 5 business days.
            </p>
            <button
              type="button"
              onClick={closeApplyModal}
              className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              Close Window
            </button>
          </div>
        ) : (
          <form onSubmit={handleApply} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor={nameInputId} className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Full Name
              </label>
              <input
                id={nameInputId}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={emailInputId} className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email Address
              </label>
              <input
                id={emailInputId}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor={resumeInputId} className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Portfolio / Resume Link
              </label>
              <input
                id={resumeInputId}
                type="url"
                value={resume}
                onChange={(e) => setResume(e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {submitting ? <AppIcon name="spinner" className="animate-spin text-sm" aria-hidden="true" /> : "Submit Application"}
            </button>
          </form>
        )}
      </Modal>

      {toast && (
        <ResponseAlert
          message={toast.message}
          variant={toast.variant}
          key={toast.message}
        />
      )}
    </div>
  );
});

// ─── 3. CONTACT SUPPORT LAYOUT ───
export const ContactSupportLayout = memo(function ContactSupportLayout({ page }: { page: CmsPage }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [inquiryCategories, setInquiryCategories] = useState<string[]>(["General Inquiry"]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);
  const supportTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const nameId = useId();
  const emailId = useId();
  const inquiryCategoriesId = useId();
  const subjectId = useId();
  const messageId = useId();

  useEffect(() => {
    return () => {
      if (supportTimeoutRef.current) {
        clearTimeout(supportTimeoutRef.current);
      }
    };
  }, []);

  const handleSubmit = useCallback((e: FormEvent) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) {
      setToast({ message: "All fields are required.", variant: "error", key: 1 });
      return;
    }
    setLoading(true);
    setToast(null);

    if (supportTimeoutRef.current) {
      clearTimeout(supportTimeoutRef.current);
    }
    supportTimeoutRef.current = setTimeout(() => {
      const storageKey = "openedtrade_support_tickets";
      let existing: unknown[] = [];
      try {
        existing = JSON.parse(localStorage.getItem(storageKey) || "[]");
      } catch {
        existing = [];
      }
      existing.push({ name, email, categories: inquiryCategories, subject, message, date: new Date().toISOString() });
      localStorage.setItem(storageKey, JSON.stringify(existing));

      setLoading(false);
      setToast({ message: "Help ticket submitted! Our support representatives will reply to your email shortly.", variant: "success", key: Date.now() });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    }, 800);
  }, [inquiryCategories, email, message, name, subject]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-slate-800 text-base mb-4 border-b border-slate-100 pb-2">Support Center</h3>

          <div className="space-y-4 text-xs sm:text-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-amber-700 border border-primary/20 shrink-0">
                <AppIcon name="headset" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Priority Support Desk</p>
                <p className="text-slate-500 text-xs mt-0.5">Average response: &lt; 2 Hours</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-amber-700 border border-primary/20 shrink-0">
                <AppIcon name="envelope" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Official Help Email</p>
                <a
                  href={`mailto:${SITE_CONFIG.contact.email}`}
                  className="text-amber-700 hover:underline text-xs mt-0.5 break-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
                >
                  {SITE_CONFIG.contact.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-amber-700 border border-primary/20 shrink-0">
                <AppIcon name="clock" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Operational Hours</p>
                <p className="text-slate-500 text-xs mt-0.5">Monday - Sunday: 24/7 Priority Shift</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h4 className="font-bold text-slate-800 text-sm mb-3">Service Level Agreement</h4>
          <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-line">
            {page.content}
          </p>
        </div>
      </div>

      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 pb-3 mb-5 border-b border-slate-100">
          Open a Help Ticket
        </h3>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor={nameId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                required
              />
            </div>
            <div className="space-y-1">
              <label htmlFor={emailId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Email Address
              </label>
              <input
                id={emailId}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor={inquiryCategoriesId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Query Categories
            </label>
            <select
              id={inquiryCategoriesId}
              value={inquiryCategories[0] ?? "General Inquiry"}
              onChange={(e) => setInquiryCategories([e.target.value])}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all cursor-pointer"
            >
              <option>General Inquiry</option>
              <option>Order Tracking &amp; Delivery</option>
              <option>Payments &amp; Refund Dispute</option>
              <option>Merchant Account Registration</option>
              <option>Technical Bug / Account Issues</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={subjectId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Inquiry Subject
            </label>
            <input
              id={subjectId}
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Need assistance with order delivery delay"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor={messageId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Detailed Message
            </label>
            <textarea
              id={messageId}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Please provide order IDs, tracking codes, or specific issues you are facing..."
              rows={5}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all resize-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 px-6 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {loading ? <AppIcon name="spinner" className="animate-spin text-sm" aria-hidden="true" /> : "Submit Help Request"}
          </button>
        </form>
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
});

const COUNTRY_RATES_INR: Record<string, number> = {
  India: 49,
  "United States": 499,
  "United Kingdom": 599,
  Canada: 549,
  Australia: 699,
  Germany: 599,
  Japan: 749,
};

const SPEED_MULTIPLIER: Record<string, { multiplier: number; days: string }> = {
  Economy: { multiplier: 0.8, days: "5-7 Days" },
  Standard: { multiplier: 1.0, days: "3-5 Days" },
  Express: { multiplier: 1.8, days: "1-2 Days" },
};

// ─── 4. SHIPPING ESTIMATOR LAYOUT ───
export const ShippingLayout = memo(function ShippingLayout({ page }: { page: CmsPage }) {
  const [country, setCountry] = useState("India");
  const [weight, setWeight] = useState("1.0");
  const [speed, setSpeed] = useState("Standard");

  const countryId = useId();
  const weightId = useId();

  const { calculated, estDays } = useMemo(() => {
    const w = parseFloat(weight);
    if (isNaN(w) || w <= 0) return { calculated: null, estDays: "3-5 Days" };
    const base = COUNTRY_RATES_INR[country] ?? 49;
    const { multiplier, days } = SPEED_MULTIPLIER[speed] || { multiplier: 1.0, days: "3-5 Days" };
    const perKgRate = country === "India" ? 40 : 250;
    const cost = base + w * perKgRate * multiplier;
    return {
      calculated: Math.round(cost),
      estDays: days,
    };
  }, [country, weight, speed]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 className="font-bold text-slate-800 text-base mb-4 border-b border-slate-100 pb-2">Rates Estimator</h3>

        <div className="space-y-4">
          <div className="space-y-1">
            <label htmlFor={countryId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Destination Region
            </label>
            <select
              id={countryId}
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all cursor-pointer"
            >
              {Object.keys(COUNTRY_RATES_INR).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor={weightId} className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Package Weight (KG)
            </label>
            <input
              id={weightId}
              type="number"
              step="0.1"
              min="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
            />
          </div>

          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Shipping Mode</span>
            <div role="group" aria-label="Shipping mode" className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 w-full">
              {Object.keys(SPEED_MULTIPLIER).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={speed === s}
                  onClick={() => setSpeed(s)}
                  className={`flex-1 text-center py-1.5 text-xs rounded-md transition-all cursor-pointer font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    speed === s ? "bg-primary text-slate-950 font-bold shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {calculated !== null && (
            <div className="mt-6 bg-slate-900 text-white rounded-xl p-4 border border-slate-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estimated Cost</span>
              <p className="text-3xl font-extrabold text-amber-400 mt-1">{formatMoney(calculated, "INR")}</p>
              <p className="text-xs text-slate-300 mt-2 font-mono">
                <AppIcon name="truck-fast" className="mr-1" aria-hidden="true" /> Transit time: {estDays}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 pb-3 mb-5 border-b border-slate-100 flex items-center gap-2">
          <AppIcon name="truck" className="text-primary" aria-hidden="true" />
          Fulfillment Rates &amp; Policies
        </h3>
        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
          {page.content}
        </div>
      </div>
    </div>
  );
});

// ─── 5. STANDARD POLICY LAYOUT ───
export const StandardPolicyLayout = memo(function StandardPolicyLayout({ page }: { page: CmsPage }) {
  const [searchVal, setSearchVal] = useState("");
  const policySearchId = useId();

  const handlePrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  const highlightContent = (text: string, search: string) => {
    const trimmedSearch = search.trim();
    if (!trimmedSearch) return text;

    const escaped = escapeRegExp(trimmedSearch);
    const regex = new RegExp(`(${escaped})`, "gi");
    const parts = text.split(regex);
    const lowerSearch = trimmedSearch.toLowerCase();

    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === lowerSearch ? (
            <mark key={i} className="bg-yellow-200 text-slate-900 font-semibold px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          ),
        )}
      </>
    );
  };

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 gap-3">
        <div className="relative w-full sm:w-64">
          <label htmlFor={policySearchId} className="sr-only">
            Search keywords in document
          </label>
          <AppIcon name="magnifying-glass" className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id={policySearchId}
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search keywords in text..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-700 focus:border-primary focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all"
          />
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          <AppIcon name="print" className="text-slate-500" aria-hidden="true" />
          Print Document
        </button>
      </div>

      <div className="p-6 sm:p-10 leading-relaxed text-slate-700 text-sm sm:text-base space-y-6">
        {page.content.split("\n\n").map((block, idx) => {
          const trimmed = block.trim();
          if (trimmed.startsWith("# ")) {
            return (
              <h1 key={idx} className="text-2xl font-extrabold text-slate-900 border-b border-slate-100 pb-2 tracking-tight">
                {highlightContent(trimmed.substring(2), searchVal)}
              </h1>
            );
          }
          if (trimmed.startsWith("## ")) {
            return (
              <h2 key={idx} className="text-xl font-bold text-slate-800 pt-3">
                {highlightContent(trimmed.substring(3), searchVal)}
              </h2>
            );
          }
          if (trimmed.startsWith("### ")) {
            return (
              <h3 key={idx} className="text-lg font-bold text-slate-800 pt-2">
                {highlightContent(trimmed.substring(4), searchVal)}
              </h3>
            );
          }
          if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
            return (
              <ul key={idx} className="list-disc pl-6 space-y-1.5 text-slate-600">
                {trimmed.split("\n").map((li, lIdx) => (
                  <li key={lIdx}>{highlightContent(li.substring(2), searchVal)}</li>
                ))}
              </ul>
            );
          }
          if (trimmed.startsWith("1. ") || /^\d+\.\s/.test(trimmed)) {
            return (
              <ol key={idx} className="list-decimal pl-6 space-y-1.5 text-slate-600">
                {trimmed.split("\n").map((li, lIdx) => (
                  <li key={lIdx}>{highlightContent(li.replace(/^\d+\.\s+/, ""), searchVal)}</li>
                ))}
              </ol>
            );
          }
          return (
            <p key={idx} className="whitespace-pre-line leading-relaxed">
              {highlightContent(trimmed, searchVal)}
            </p>
          );
        })}
      </div>
    </div>
  );
});
