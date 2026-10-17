"use client";

import Link from "next/link";

import type { ShopData } from "@/types/shop";

type ProductSellerInfoProps = {
  shop?: ShopData;
  brand?: string;
};

export function ProductSellerInfo({ shop, brand = "Seller" }: ProductSellerInfoProps) {
  if (!shop) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h3 className="text-lg font-semibold text-slate-900">Seller Information</h3>
        <p className="mt-2 text-sm text-slate-600">Sold and fulfilled by {brand}. Seller profile is not currently available.</p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Seller Information</h3>
          <p className="mt-1 text-sm text-slate-600">{shop.shop_name || shop.name}</p>
        </div>

        <Link href={`/shop/${encodeURIComponent(shop.shop_slug || shop.shop_id || shop.slug || "")}`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700">
          <i className="fa-solid fa-store text-xs" />
          Visit Shop
        </Link>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Seller Rating</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{(shop.rating ?? 4.5).toFixed(1)} / 5.0</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Response Rate</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{shop.stats?.responseRate ?? 95}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs uppercase tracking-wide text-slate-500">Badge</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{shop.isVerified ? (shop.verificationLevel || "Verified Merchant") : "Standard Seller"}</p>
        </div>
      </div>
    </section>
  );
}
