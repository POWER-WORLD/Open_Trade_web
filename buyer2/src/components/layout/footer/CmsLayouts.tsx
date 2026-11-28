"use client";

import { memo, useCallback, useEffect, useRef, useState, FormEvent, useMemo } from "react";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import type { PlatformCmsMetrics } from "@/utils/cmsMetrics";
import {
  deriveAboutUsStatItems,
  fetchPlatformCmsMetrics,
} from "@/utils/cmsMetrics";

import type { CmsPage } from "@/types/cms";
import { AppIcon } from "@/components/ui/AppIcon";

export interface AboutUsLayoutProps {
  page: CmsPage;
  metrics?: PlatformCmsMetrics | null;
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

    loadMetrics();
    return () => {
      isMounted = false;
    };
  }, [initialMetrics]);

  const platformMetrics = initialMetrics ?? fetchedMetrics;
  const resolvedLoading = initialMetrics ? false : isLoadingMetrics;

  const stats = useMemo(() => {
    return deriveAboutUsStatItems(platformMetrics);
  }, [platformMetrics]);

  const team = [
    { name: "Sarah Jenkins", role: "CEO & Co-Founder", initials: "SJ", bio: "Former VP of Commerce at global retail tech leaders." },
    { name: "Marcus Chen", role: "CTO & Co-Founder", initials: "MC", bio: "Decentralized systems architect with extensive distributed infrastructure experience." },
    { name: "David Kovač", role: "VP of Logistics", initials: "DK", bio: "Pioneered same-day urban courier routing algorithms." },
  ];

  return (
    <div className="space-y-12">
      {/* Brand Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-8 sm:p-12 border border-amber-300 relative overflow-hidden shadow-md text-slate-950">
        <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex rounded-full bg-white/80 px-3 py-1 text-xs font-extrabold text-slate-950 border border-white/60 mb-4">
            Our Journey
          </span>
          <h2 className="text-3xl font-extrabold text-slate-950 sm:text-4xl tracking-tight">
            Reimagining Global Digital Commerce
          </h2>
          <p className="mt-4 text-base text-slate-900 leading-relaxed">
            OpenedTrade started with a simple belief: that local merchants, delivery drivers, and service operators are the heartbeat of the economy. We build the code that coordinates them.
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4" role="region" aria-label="Platform dynamic statistics">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-2xl p-5 text-center shadow-sm hover:border-slate-300 transition-colors"
            title={stat.helperText}
          >
            <p className="text-3xl font-extrabold text-slate-800" aria-label={`${stat.value} ${stat.label}`}>
              {resolvedLoading && !platformMetrics ? (
                <span className="inline-block h-8 w-16 animate-pulse rounded bg-slate-200" />
              ) : (
                stat.value
              )}
            </p>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Structured Text Content */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 mb-5">
          Company Overview
        </h3>
        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
          {page.content}
        </div>
      </div>

      {/* Leadership Bios */}
      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Our Leadership Team</h3>
          <p className="text-sm text-slate-500 mt-1">Meet the innovators guiding the OpenedTrade platform.</p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {team.map((member, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center hover:shadow-md transition-all">
              <div className="h-16 w-16 bg-gradient-to-br from-primary to-primary-dark font-bold text-xl text-slate-950 flex items-center justify-center rounded-2xl shadow-md mb-4">
                {member.initials}
              </div>
              <h4 className="text-base font-bold text-slate-800">{member.name}</h4>
              <p className="text-xs font-bold text-primary uppercase tracking-wider mt-0.5">{member.role}</p>
              <p className="text-xs text-slate-500 mt-3 leading-relaxed">{member.bio}</p>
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

  useEffect(() => {
    return () => {
      if (submitTimeoutRef.current) {
        clearTimeout(submitTimeoutRef.current);
      }
    };
  }, []);

  const jobs: Job[] = [
    { id: "eng-1", title: "Senior Frontend Engineer", dept: "Engineering", loc: "Remote (Global)", type: "Full-Time" },
    { id: "eng-2", title: "Staff Backend Specialist", dept: "Engineering", loc: "Remote / Hybrid (Austin)", type: "Full-Time" },
    { id: "ops-1", title: "Global Logistics Coordinator", dept: "Operations", loc: "Austin, TX Office", type: "Full-Time" },
    { id: "des-1", title: "Lead Product UI Designer", dept: "Design", loc: "Remote (Europe/US)", type: "Full-Time" },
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
    }, 1200);
  }, [activeJob?.id, activeJob?.title, email, name, resume]);

  const closeApplyModal = useCallback(() => {
    setActiveJob(null);
    setSuccess(false);
    setToast(null);
  }, []);

  return (
    <div className="space-y-12">
      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 p-8 sm:p-12 border border-amber-300 text-slate-950 relative overflow-hidden shadow-lg">
        <div className="absolute -right-20 -bottom-20 h-44 w-44 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="max-w-2xl relative z-10">
          <span className="inline-flex rounded-full bg-primary/20 px-3 py-1 text-xs font-semibold text-primary border border-primary/30 mb-4">
            Join Our Mission
          </span>
          <h2 className="text-3xl font-extrabold sm:text-4xl tracking-tight">
            Build the Future of Digital Commerce
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-900 leading-relaxed">
            We are hiring builders who value autonomy, clean code, and creating real-world economic impacts. Work from anywhere on our global mission.
          </p>
        </div>
      </div>

      {/* Job Board List */}
      <div className="space-y-6">
        <div>
          <h3 className="text-xl font-bold text-slate-800">Current Job Openings</h3>
          <p className="text-sm text-slate-500 mt-0.5">Explore active roles across our remote-first departments.</p>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {jobs.map((job) => (
            <div key={job.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between hover:border-slate-300 transition-colors gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 border border-slate-200/50 px-2 py-0.5 rounded-full">
                  {job.dept}
                </span>
                <h4 className="text-base font-bold text-slate-800 mt-2">{job.title}</h4>
                <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <AppIcon name="location-dot" /> {job.loc}
                  </span>
                  <span className="flex items-center gap-1">
                    <AppIcon name="clock" /> {job.type}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveJob(job)}
                className="bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 px-4 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer active:scale-95 text-center"
              >
                Apply Now
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Description Area */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 border-b border-slate-100 pb-3 mb-5">
          Work Culture &amp; Benefits
        </h3>
        <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
          {page.content}
        </div>
      </div>

      {/* Apply Modal */}
      {activeJob && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeApplyModal} />
          
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gray-700/50 bg-[#1e293b] text-white p-6 shadow-2xl animate-fadeInUp animate-duration-200">
            <button
              onClick={closeApplyModal}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-gray-800/80 text-gray-400 transition hover:bg-gray-700 hover:text-white"
            >
              <AppIcon name="xmark" className="text-sm" />
            </button>

            <h3 className="text-lg font-bold mb-1">Apply for Position</h3>
            <p className="text-xs text-primary font-bold uppercase tracking-wider mb-4">{activeJob.title}</p>

            {success ? (
              <div className="text-center py-6">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  <AppIcon name="check" className="text-base" />
                </div>
                <h4 className="text-base font-bold text-slate-100">Application Submitted!</h4>
                <p className="mt-1.5 text-xs text-gray-400">Our HR coordinator will review your profile and contact you within 5 business days.</p>
                <button
                  type="button"
                  onClick={closeApplyModal}
                  className="mt-5 w-full bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-gray-700 bg-white px-3.5 py-2 text-sm border-slate-300 text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-gray-700 bg-white px-3.5 py-2 text-sm border-slate-300 text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Portfolio / Resume Link</label>
                  <input
                    type="url"
                    value={resume}
                    onChange={(e) => setResume(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="w-full rounded-lg border border-gray-700 bg-white px-3.5 py-2 text-sm border-slate-300 text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-400 transition-all"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? <AppIcon name="spinner" className="animate-spin text-sm" /> : "Submit Application"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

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
  const [category, setCategory] = useState("General Inquiry");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; variant: "success" | "error" | "info"; key: number } | null>(null);
  const supportTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
      existing.push({ name, email, category, subject, message, date: new Date().toISOString() });
      localStorage.setItem(storageKey, JSON.stringify(existing));

      setLoading(false);
      setToast({ message: "Help ticket submitted! Our support representatives will reply to your email shortly.", variant: "success", key: Date.now() });
      setName("");
      setEmail("");
      setSubject("");
      setMessage("");
    }, 1000);
  }, [category, email, message, name, subject]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      
      {/* Left panel: Info & Address */}
      <div className="lg:col-span-1 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-slate-800 text-base mb-4 border-b border-slate-100 pb-2">Support Center</h3>
          
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <AppIcon name="headset" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Priority Support Desk</p>
                <p className="text-slate-500 text-xs mt-0.5">Average response: &lt; 2 Hours</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <AppIcon name="envelope" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Official Help Email</p>
                <a href="mailto:support@openedtrade.com" className="text-amber-600 hover:underline text-xs mt-0.5">support@openedtrade.com</a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <AppIcon name="clock" />
              </span>
              <div>
                <p className="font-bold text-slate-700">Operational Hours</p>
                <p className="text-slate-500 text-xs mt-0.5">Monday - Sunday: 24/7 Priority Shift</p>
              </div>
            </div>
          </div>
        </div>

        {/* CMS Text */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h4 className="font-bold text-slate-800 text-sm mb-3">Service Level Agreement</h4>
          <p className="text-xs text-slate-500 leading-relaxed whitespace-pre-line">
            {page.content}
          </p>
        </div>
      </div>

      {/* Right panel: Contact Form */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 pb-3 mb-5 border-b border-slate-100">
          Open a Help Ticket
        </h3>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Query Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all cursor-pointer"
            >
              <option>General Inquiry</option>
              <option>Order Tracking &amp; Delivery</option>
              <option>Payments &amp; Refund Dispute</option>
              <option>Merchant Account Registration</option>
              <option>Technical Bug / Account Issues</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inquiry Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Need assistance with order delivery delay"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Detailed Message</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Please provide order IDs, tracking codes, or specific issues you are facing..."
              rows={5}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all resize-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-slate-950 px-6 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center shrink-0 cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {loading ? <AppIcon name="spinner" className="animate-spin text-sm" /> : "Submit Help Request"}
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

const COUNTRY_RATES: Record<string, number> = {
  "United States": 5.0,
  "United Kingdom": 7.5,
  "Canada": 6.0,
  "Australia": 9.0,
  "Germany": 8.0,
  "Japan": 10.0,
};

const SPEED_MULTIPLIER: Record<string, { multiplier: number; days: string }> = {
  "Economy": { multiplier: 0.8, days: "5-7 Days" },
  "Standard": { multiplier: 1.0, days: "3-5 Days" },
  "Express": { multiplier: 1.8, days: "1-2 Days" },
};

// ─── 4. SHIPPING ESTIMATOR LAYOUT ───
export const ShippingLayout = memo(function ShippingLayout({ page }: { page: CmsPage }) {
  const [country, setCountry] = useState("United States");
  const [weight, setWeight] = useState("1.0");
  const [speed, setSpeed] = useState("Standard");

  const { calculated, estDays } = useMemo(() => {
    const w = parseFloat(weight);
    if (isNaN(w) || w <= 0) return { calculated: null, estDays: "3-5 Days" };
    const base = COUNTRY_RATES[country] || 5.0;
    const { multiplier, days } = SPEED_MULTIPLIER[speed] || { multiplier: 1.0, days: "3-5 Days" };
    const cost = base + (w * 2.5) * multiplier;
    return {
      calculated: parseFloat(cost.toFixed(2)),
      estDays: days,
    };
  }, [country, weight, speed]);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      
      {/* Left panel: Lookup Tool */}
      <div className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <h3 className="font-bold text-slate-800 text-base mb-4 border-b border-slate-100 pb-2">Rates Estimator</h3>
        
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Destination Region</label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all cursor-pointer"
            >
              {Object.keys(COUNTRY_RATES).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Package Weight (KG)</label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm text-slate-800 focus:bg-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Shipping Mode</label>
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 w-full">
              {Object.keys(SPEED_MULTIPLIER).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`flex-1 text-center py-1.5 text-xs rounded-md transition-all cursor-pointer font-medium ${
                    speed === s ? "bg-primary text-slate-950 font-bold shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {calculated !== null && (
            <div className="mt-6 bg-slate-900 text-white rounded-xl p-4 border border-gray-800 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Estimated Cost</span>
              <p className="text-3xl font-extrabold text-primary mt-1">${calculated.toFixed(2)}</p>
              <p className="text-xs text-gray-400 mt-2 font-mono"><AppIcon name="truck-fast" className="mr-1" /> Transit time: {estDays}</p>
            </div>
          )}
        </div>
      </div>

      {/* Right panel: Static details */}
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <h3 className="text-xl font-bold text-slate-800 pb-3 mb-5 border-b border-slate-100 flex items-center gap-2">
          <AppIcon name="truck" className="text-primary" />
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

  const handlePrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  const highlightContent = (text: string, search: string) => {
    if (!search.trim()) return text;
    const parts = text.split(new RegExp(`(${search})`, "gi"));
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === search.toLowerCase() ? (
            <mark key={i} className="bg-yellow-200 text-slate-900 font-semibold px-0.5 rounded">{part}</mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
      
      {/* Policy Options toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b border-slate-100 bg-slate-50 gap-3">
        <div className="relative w-full sm:w-64">
          <AppIcon name="magnifying-glass" className="absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search keywords in text..."
            className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-700 focus:border-primary focus:outline-none transition-all"
          />
        </div>
        <button
          onClick={handlePrint}
          className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-95 cursor-pointer shrink-0"
        >
          <AppIcon name="print" className="text-slate-500" />
          Print Document
        </button>
      </div>

      {/* Document Text */}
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
