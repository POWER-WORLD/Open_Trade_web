"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
  MapPin,
  RotateCcw,
  Package,
  Wrench,
  Layers,
  ArrowRight,
  Info,
  AlertCircle
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchEligibleShops } from "@/services/applications";
import type { ApplicationRole, ShopOption } from "@/types/application";
import { cn } from "@/lib/utils";

interface ShopSelectionStepProps {
  role: ApplicationRole;
  selectedShopId: string;
  selectedShopName: string;
  onSelectShop: (shop: ShopOption) => void;
  onClearShop: () => void;
  onContinue?: () => void;
}

export default function ShopSelectionStep({
  role,
  selectedShopId,
  selectedShopName,
  onSelectShop,
  onClearShop,
  onContinue
}: ShopSelectionStepProps) {
  const [shops, setShops] = useState<ShopOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "goods" | "services" | "hybrid_seller">("all");
  const [customShopId, setCustomShopId] = useState("");

  const loadShops = useCallback(
    async (forceRefresh = false, signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const data = await fetchEligibleShops(role, signal, forceRefresh);
        if (!signal?.aborted) {
          setShops(data);
        }
      } catch (err: unknown) {
        if (!signal?.aborted) {
          const message = err instanceof Error ? err.message : "Failed to load verified merchants.";
          setLoadError(message);
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [role]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchEligibleShops(role, controller.signal, false).then(
      (data) => {
        if (!controller.signal.aborted) {
          setShops(data);
          setLoadError(null);
          setLoading(false);
        }
      },
      (err: unknown) => {
        if (!controller.signal.aborted) {
          const message = err instanceof Error ? err.message : "Failed to load verified merchants.";
          setLoadError(message);
          setLoading(false);
        }
      }
    );
    return () => {
      controller.abort();
    };
  }, [role]);

  const filteredShops = useMemo(() => {
    return shops.filter((shop) => {
      if (typeFilter !== "all" && shop.shopType !== typeFilter) {
        return false;
      }
      if (!searchQuery.trim()) {
        return true;
      }
      const q = searchQuery.toLowerCase();
      const matchName = shop.shop_name.toLowerCase().includes(q);
      const matchId = shop.shop_id.toLowerCase().includes(q);
      const matchSeller = shop.seller_id.toLowerCase().includes(q);
      const matchCity = (shop.city || "").toLowerCase().includes(q);
      const matchType = (shop.sellerTypeLabel || "").toLowerCase().includes(q);
      return matchName || matchId || matchSeller || matchCity || matchType;
    });
  }, [shops, searchQuery, typeFilter]);

  const selectedShop = useMemo(() => {
    return shops.find((s) => s.shop_id === selectedShopId) || null;
  }, [shops, selectedShopId]);

  function handleManualApply() {
    if (!customShopId.trim()) return;
    const existing = shops.find((s) => s.shop_id.toLowerCase() === customShopId.trim().toLowerCase());
    if (existing) {
      onSelectShop(existing);
    } else {
      onSelectShop({
        shop_id: customShopId.trim(),
        seller_id: "",
        shop_name: `Shop (${customShopId.trim()})`,
        shopType: role === "delivery-agent" ? "goods" : "services",
        sellerTypeLabel: role === "delivery-agent" ? "Goods Seller" : "Services Seller",
        shopStatus: "active"
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Scope & Confidentiality Banner */}
      <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-6 transition-all">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-900">
              <Sparkles className="h-3.5 w-3.5 text-slate-900" />
              Confidential Merchant Application
            </div>
            <h4 className="text-base font-bold text-slate-900 sm:text-lg">
              Select the Specific Store / Merchant You Wish to Join
            </h4>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
              Your candidate profile, contact information, and verification documents will be visible{" "}
              <strong className="text-slate-900 font-bold">strictly to the chosen merchant&apos;s operations desk</strong>.
              Other sellers in the marketplace will have zero access to your application.
            </p>
          </div>
        </div>
      </div>

      {/* Selected Shop Highlight Card (if selected) */}
      {selectedShopId ? (
        <Card className="relative overflow-hidden rounded-3xl border-2 border-slate-900 bg-slate-900 text-white p-6 shadow-xl transition-all">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Target Merchant Selected
              </div>
              <h3 className="text-2xl font-black tracking-tight text-white">
                {selectedShop?.shop_name || selectedShopName || selectedShopId}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="font-mono bg-slate-800 px-2.5 py-1 rounded-xl border border-slate-700">
                  ID: {selectedShopId}
                </span>
                <span className="rounded-xl bg-slate-800 px-2.5 py-1 border border-slate-700 font-semibold text-slate-200">
                  {selectedShop?.sellerTypeLabel || (role === "delivery-agent" ? "Goods Seller" : "Services Seller")}
                </span>
                {selectedShop?.city ? (
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedShop.city}
                    {selectedShop.state ? `, ${selectedShop.state}` : ""}
                  </span>
                ) : (
                  <span className="text-slate-400">OpenTrade Verified Merchant Hub</span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 pt-2 sm:pt-0">
              <Button
                type="button"
                variant="outline"
                onClick={onClearShop}
                className="bg-transparent border-slate-700 text-slate-200 hover:bg-slate-800 hover:text-white rounded-2xl py-3 px-4 text-xs font-bold"
              >
                <RotateCcw className="h-4 w-4" />
                Change Store
              </Button>
              {onContinue ? (
                <Button
                  type="button"
                  onClick={onContinue}
                  className="bg-white text-slate-900 hover:bg-slate-100 rounded-2xl py-3 px-5 text-xs font-bold shadow-lg"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
          </div>
        </Card>
      ) : null}

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-lg font-bold text-slate-900">
              Available {role === "delivery-agent" ? "Stores & Warehouses" : "Service Providers & Centers"}
            </h4>
            <p className="text-xs text-slate-500">
              {role === "delivery-agent"
                ? "Physical goods merchants and hybrid store chains hiring delivery personnel."
                : "Professional service operators and maintenance centers hiring skilled technicians."}
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTypeFilter("all")}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                typeFilter === "all" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              All ({shops.length})
            </button>
            {role === "delivery-agent" ? (
              <button
                type="button"
                onClick={() => setTypeFilter("goods")}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                  typeFilter === "goods" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Goods Stores
              </button>
            ) : null}
            {role === "service-executor" ? (
              <button
                type="button"
                onClick={() => setTypeFilter("services")}
                className={cn(
                  "rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                  typeFilter === "services" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Services Only
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setTypeFilter("hybrid_seller")}
              className={cn(
                "rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                typeFilter === "hybrid_seller" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
              )}
            >
              Hybrid Stores
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="w-full rounded-2xl border border-slate-300 bg-slate-50 pl-11 pr-4 py-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 transition-all"
            placeholder="Search by store name, shop ID (e.g. SHP-905200), or city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Shop Cards Grid */}
      {loading ? (
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-12 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-900 border-t-transparent" />
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-500">
            Loading verified merchants...
          </p>
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center space-y-4">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-rose-900">Unable to load verified merchants</p>
            <p className="text-xs text-rose-700 max-w-md mx-auto">{loadError}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadShops(true)}
            className="rounded-xl border-rose-300 bg-white text-rose-800 hover:bg-rose-100 text-xs font-bold"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Loading Merchants
          </Button>
        </div>
      ) : filteredShops.length > 0 ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredShops.map((shop) => {
            const isSelected = selectedShopId === shop.shop_id;
            const isGoods = shop.shopType === "goods";
            const isHybrid = shop.shopType === "hybrid_seller";

            return (
              <div
                key={shop.shop_id}
                onClick={() => onSelectShop(shop)}
                className={cn(
                  "group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-5 transition-all duration-200 hover:-translate-y-0.5",
                  isSelected
                    ? "border-slate-900 bg-slate-900 text-white shadow-lg ring-2 ring-slate-900/20"
                    : "border-slate-200 bg-white hover:border-slate-400 hover:shadow-md"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold transition-colors",
                        isSelected
                          ? "bg-white text-slate-900"
                          : "bg-slate-100 text-slate-900 group-hover:bg-slate-200"
                      )}
                    >
                      {isHybrid ? (
                        <Layers className="h-5 w-5" />
                      ) : isGoods ? (
                        <Package className="h-5 w-5" />
                      ) : (
                        <Wrench className="h-5 w-5" />
                      )}
                    </div>

                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                        isSelected
                          ? "bg-slate-800 text-slate-200 border border-slate-700"
                          : isHybrid
                            ? "bg-purple-100 text-purple-900 border border-purple-200"
                            : isGoods
                              ? "bg-sky-100 text-sky-900 border border-sky-200"
                              : "bg-amber-100 text-amber-900 border border-amber-200"
                      )}
                    >
                      {shop.sellerTypeLabel}
                    </span>
                  </div>

                  <div>
                    <h5
                      className={cn(
                        "text-base font-bold tracking-tight line-clamp-1",
                        isSelected ? "text-white" : "text-slate-900"
                      )}
                    >
                      {shop.shop_name}
                    </h5>
                    <p
                      className={cn(
                        "mt-1 font-mono text-xs",
                        isSelected ? "text-slate-300" : "text-slate-500"
                      )}
                    >
                      ID: {shop.shop_id}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs">
                    <MapPin className={cn("h-3.5 w-3.5 shrink-0", isSelected ? "text-slate-400" : "text-slate-400")} />
                    <span
                      className={cn(
                        "truncate",
                        isSelected ? "text-slate-300" : "text-slate-600"
                      )}
                    >
                      {shop.city ? `${shop.city}${shop.state ? `, ${shop.state}` : ""}` : "Marketplace Partner"}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200/50 mt-4 flex items-center justify-between">
                  <span
                    className={cn(
                      "text-xs font-bold",
                      isSelected ? "text-emerald-400" : "text-slate-500 group-hover:text-slate-900"
                    )}
                  >
                    {isSelected ? "✓ Selected Store" : "Click to select"}
                  </span>
                  <div
                    className={cn(
                      "flex h-6 w-6 items-center justify-center rounded-full border transition-all",
                      isSelected
                        ? "border-emerald-400 bg-emerald-400 text-slate-900"
                        : "border-slate-300 bg-white group-hover:border-slate-500"
                    )}
                  >
                    {isSelected ? <CheckCircle2 className="h-4 w-4" /> : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-8 text-center space-y-4">
          <Info className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm font-bold text-slate-700">No matching stores found for &quot;{searchQuery}&quot;</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Try searching with a different term, or enter your employer&apos;s Shop ID manually below.
          </p>
        </div>
      )}

      {/* Manual Shop ID Fallback Option */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-slate-900">Have a direct Shop Referral Code or ID?</p>
            <p className="text-xs text-slate-500">
              If your manager gave you an invitation code or specific Shop ID (e.g. SHP-905200-7RQQKD), enter it here.
            </p>
          </div>
          <div className="flex gap-2 sm:w-auto w-full">
            <input
              type="text"
              placeholder="e.g. SHP-905200-7RQQKD"
              value={customShopId}
              onChange={(e) => setCustomShopId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleManualApply}
              className="rounded-xl text-xs font-bold whitespace-nowrap"
            >
              Apply to ID
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
