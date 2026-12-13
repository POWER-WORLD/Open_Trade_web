'use client';

import React from 'react';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  ShoppingCart,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Info
} from 'lucide-react';

const ProductCartPage: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Abandoned Carts Analysis"
        subtitle="Track incomplete checkouts and follow up on uncompleted storefront sessions."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/analytics/products" className="inline-flex items-center gap-1.5">
              Product Performance
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          label="Abandonment Rate"
          value="—"
          icon={AlertTriangle}
          colorClass="bg-rose-50 text-rose-600 border-rose-100"
          helper="Requires buyer cart telemetry"
        />
        <MetricCard
          label="Recovery Success Rate"
          value="—"
          icon={CheckCircle2}
          colorClass="bg-emerald-50 text-emerald-600 border-emerald-100"
          helper="Requires buyer cart telemetry"
        />
        <MetricCard
          label="Recovered Revenue"
          value="—"
          icon={ShoppingCart}
          colorClass="bg-indigo-50 text-indigo-600 border-indigo-100"
          helper="Requires buyer cart telemetry"
        />
        <MetricCard
          label="Revenue at Risk"
          value="—"
          icon={AlertTriangle}
          colorClass="bg-amber-50 text-amber-600 border-amber-100"
          helper="Requires buyer cart telemetry"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Incomplete Checkout Sessions</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            Direct log of shoppers who initiated checkout without finalizing payment.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-14 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <Info className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-foreground">
              Abandoned cart tracking is not yet enabled
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
              Storefront checkout-session tracking has not reported any abandoned cart events for this shop yet. Review active orders or product conversion metrics in the meantime.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link href="/seller/orders">View Orders</Link>
              </Button>
              <Button asChild size="sm" className="rounded-xl">
                <Link href="/seller/promotions/coupons">Create Recovery Coupon</Link>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductCartPage;
