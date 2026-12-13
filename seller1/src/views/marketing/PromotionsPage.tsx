'use client';

import React from 'react';
import Link from 'next/link';
import { Tag, Percent, BarChart3, ArrowRight, Megaphone, BadgePercent } from 'lucide-react';
import PageHeader from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

const PromotionsPage: React.FC = () => {
  const hubs = [
    {
      title: 'Promo Coupons',
      description: 'Generate customer coupon codes, flat or percentage basket limits, and usage cap thresholds.',
      icon: Tag,
      color: 'from-blue-500 to-indigo-500',
      textColor: 'text-indigo-600',
      bgColor: 'bg-indigo-50 border-indigo-100',
      link: '/seller/promotions/coupons'
    },
    {
      title: 'Flash Sales & Deals',
      description: 'Schedule time-limited price drops, catalog discounts, and specialized item offers.',
      icon: Percent,
      color: 'from-pink-500 to-rose-500',
      textColor: 'text-rose-600',
      bgColor: 'bg-rose-50 border-rose-100',
      link: '/seller/promotions/flash-sales'
    },
    {
      title: 'Campaign Analytics',
      description: 'Track conversion rates, total revenue driven, and discount metrics for active promotions.',
      icon: BarChart3,
      color: 'from-emerald-500 to-teal-500',
      textColor: 'text-emerald-600',
      bgColor: 'bg-emerald-50 border-emerald-100',
      link: '/seller/promotions/campaigns'
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Discounts & Promotions"
        subtitle="Access marketing tools, generate discount voucher keys, and launch product conversion deals."
        actions={
          <>
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link href="/seller/promotions/coupons">Manage Coupons</Link>
            </Button>
            <Button asChild size="sm" className="rounded-xl">
              <Link href="/seller/promotions/flash-sales">Flash Sales</Link>
            </Button>
          </>
        }
      />

      {/* Hub Categories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {hubs.map((hub) => {
          const Icon = hub.icon;
          return (
            <Card key={hub.title} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border border-slate-200/80 rounded-2xl flex flex-col justify-between">
              <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${hub.color}`} />
              <CardContent className="p-6 space-y-4">
                <div className={`w-12 h-12 rounded-2xl ${hub.bgColor} border flex items-center justify-center`}>
                  <Icon className={`w-6 h-6 ${hub.textColor}`} />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {hub.title}
                  </h3>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    {hub.description}
                  </p>
                </div>
              </CardContent>
              <div className="p-6 pt-0 border-t border-slate-50">
                <Link
                  href={hub.link}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-indigo-600 transition"
                >
                  Configure Rules
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Campaign Strategy Card */}
      <div className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-pink-500/5 rounded-full blur-3xl -z-10" />
        
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-semibold uppercase tracking-wider">
            <Megaphone className="w-3.5 h-3.5" />
            Seller Tip
          </div>
          <h2 className="text-xl font-bold">Boost Conversion with targeted Flash Sales</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Sellers running promotions see an average of **28% increase in order conversions**. Use coupons to reward first-time B2B buyers or set flash sales to liquidate low-movement warehouse stock during weekends.
          </p>
        </div>

        <div className="shrink-0 flex gap-3">
          <Link
            href="/seller/promotions/coupons"
            className="px-5 py-3 rounded-2xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 transition shadow-md"
          >
            Create Coupon
          </Link>
          <Link
            href="/seller/promotions/flash-sales"
            className="px-5 py-3 rounded-2xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition shadow-md"
          >
            Schedule Flash Sale
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PromotionsPage;
