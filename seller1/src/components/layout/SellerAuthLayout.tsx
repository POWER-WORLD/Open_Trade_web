import React, { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Store, Zap } from 'lucide-react';
import { OpenedTradeLogo } from '@/components/ui/OpenedTradeLogo';
import { cn } from '@/lib/utils';

export interface SellerAuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  topActionLabel?: string;
  topActionTo?: string;
}

const SELLER_HIGHLIGHTS = [
  {
    icon: Store,
    text: 'Manage products, services, inventory, and store operations in one unified hub.',
  },
  {
    icon: ShieldCheck,
    text: 'Verified merchant onboarding, secure OTP access, and transparent payout tracking.',
  },
  {
    icon: Zap,
    text: 'Fast order dispatch, booking calendars, and real-time customer communication.',
  },
];

/**
 * Shared standalone authentication layout aligned with buyer2's AuthLayout design system.
 */
export const SellerAuthLayout: React.FC<SellerAuthLayoutProps> = ({
  children,
  title,
  subtitle,
  maxWidthClass = 'max-w-2xl mx-auto lg:mx-0',
  topActionLabel = 'Seller Login',
  topActionTo = '/seller/login',
}) => {
  return (
    <main className="relative flex min-h-screen flex-col justify-center overflow-hidden bg-[radial-gradient(circle_at_top_left,_#fef3c7_0%,_#ffffff_45%,_#f8fafc_100%)] px-4 py-8 sm:px-6 lg:px-8">
      <div
        className="pointer-events-none absolute -left-16 top-14 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 bottom-10 h-60 w-60 rounded-full bg-orange-400/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col gap-7 lg:flex-row lg:items-stretch lg:gap-10">
        {/* Desktop Brand Showcase Panel */}
        <section
          aria-label="OpenedTrade Seller Hub overview"
          className="hidden lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:rounded-3xl lg:border lg:border-amber-200/60 lg:bg-white/85 lg:p-8 lg:shadow-xl lg:backdrop-blur"
        >
          <div>
            <div className="mb-6 flex items-center justify-between gap-3">
              <OpenedTradeLogo size="lg" showTagline href="/seller/login" />
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                Seller Hub
              </span>
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight text-slate-900 sm:text-4xl">
              Scale your business on OpenedTrade.
            </h1>
            <p className="mt-3 max-w-md text-sm font-medium leading-relaxed text-slate-600">
              Your merchant command center for multi-channel retail, wholesale distribution, and
              local service fulfillment.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {SELLER_HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Icon size={18} aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-slate-700">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Form Column */}
        <section className="flex w-full flex-col justify-center lg:flex-1">
          <div className="mb-5 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <OpenedTradeLogo size="md" href="/seller/login" />
            </div>
            <Link
              to={topActionTo}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
            >
              {topActionLabel}
            </Link>
          </div>

          <div className={cn('w-full', maxWidthClass)}>
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xl sm:p-8">
              <div className="mb-6">
                <h2 className="text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
                )}
              </div>
              {children}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default SellerAuthLayout;

