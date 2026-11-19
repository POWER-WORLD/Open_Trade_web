"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CartItemRowSkeleton, CircularSpinner } from "@/components/ui/SkeletonLoader";
import { ServiceBookingModal, buildDefaultBookingPlans } from "@/components/service/ServiceBookingModal";
import type { BookingFormData } from "@/components/service/ServiceBookingModal";
import { getServiceById } from "@/lib/serviceData";
import { buyerApi } from "@/services/api";
import type { BuyerCartItem } from "@/types/account";

type CartPayload = {
  items: BuyerCartItem[];
  total_items: number;
  total_estimated_price: number;
  currency: string;
  has_price_changes?: boolean;
  unavailable_count?: number;
};

// ─── Cart Item Row ─────────────────────────────────────────────────────────────
function CartItemRow({
  item,
  isBusy,
  onUpdateQuantity,
  onRemove,
}: {
  item: BuyerCartItem;
  isBusy: boolean;
  onUpdateQuantity: (qty: number) => void;
  onRemove: () => void;
}) {
  const isService = (item.product_or_service ?? item.item_type) === "service";
  const isUnavailable = item.is_available === false;

  return (
    <div className={`flex items-center gap-3 rounded-xl border p-3 transition ${
      isUnavailable
        ? "border-rose-200 bg-rose-50/40 opacity-80"
        : "border-slate-200 bg-white hover:border-slate-300"
    }`}>
      <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
        {item.order_item_thumbnail ? (
          <Image
            src={item.order_item_thumbnail}
            alt={item.order_item_name}
            fill
            sizes="64px"
            className={`object-cover ${isUnavailable ? "grayscale" : ""}`}
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <i className={`${isService ? "fa-solid fa-calendar-check" : "fa-solid fa-box"} text-slate-400`} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className={`line-clamp-2 text-sm font-semibold ${isUnavailable ? "text-slate-600 line-through" : "text-slate-900"}`}>
            {item.order_item_name}
          </p>
          {isUnavailable && (
            <span className="inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 uppercase tracking-wide">
              {item.availability_status === 'discontinued' ? 'Discontinued' : item.availability_status === 'out_of_stock' ? 'Out of Stock' : 'Unavailable'}
            </span>
          )}
        </div>

        {isUnavailable ? (
          <p className="mt-0.5 text-xs text-rose-600 font-medium">
            This item is no longer available in the catalog and cannot be checked out.
          </p>
        ) : (
          <div className="mt-0.5 flex items-center gap-2 flex-wrap">
            <p className="text-xs font-bold text-primary">
              {item.order_item_currency ?? "INR"} {typeof item.order_item_price === "number" ? item.order_item_price.toFixed(2) : "0.00"}
            </p>
            {item.price_changed && item.original_price !== undefined && item.original_price !== null && (
              <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
                <i className="fa-solid fa-circle-info text-[9px]" />
                Price updated (Was {item.order_item_currency ?? "INR"} {item.original_price.toFixed(2)})
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-shrink-0 flex-col items-end gap-2">
        {!isService && !isUnavailable && (
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1">
            <button type="button" disabled={isBusy || item.order_item_quantity <= 1} onClick={() => onUpdateQuantity(Math.max(1, item.order_item_quantity - 1))} className="flex h-5 w-5 items-center justify-center rounded text-slate-600 transition hover:bg-slate-200 disabled:opacity-40">
              <i className="fa-solid fa-minus text-[9px]" />
            </button>
            <span className="min-w-[20px] text-center text-xs font-bold text-slate-900 flex items-center justify-center">
              {isBusy ? <CircularSpinner sizeClass="h-3 w-3" colorClass="border-slate-800" /> : item.order_item_quantity}
            </span>
            <button type="button" disabled={isBusy} onClick={() => onUpdateQuantity(Math.min(99, item.order_item_quantity + 1))} className="flex h-5 w-5 items-center justify-center rounded text-slate-600 transition hover:bg-slate-200 disabled:opacity-40">
              <i className="fa-solid fa-plus text-[9px]" />
            </button>
          </div>
        )}
        <button type="button" disabled={isBusy} onClick={onRemove} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50">
          {isBusy && <CircularSpinner sizeClass="h-2.5 w-2.5" colorClass="border-rose-600" />}
          <span>Remove</span>
        </button>
      </div>
    </div>
  );
}

// ─── Main Cart Page ────────────────────────────────────────────────────────────
export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartPayload | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  // Which service item is currently being booked (modal)
  const [bookingItem, setBookingItem] = useState<BuyerCartItem | null>(null);

  const loadCart = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError("");
    try {
      const response = await buyerApi.getCart();
      setCart(response?.data ?? null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to load cart.";
      setError(message);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => { void loadCart(); }, [loadCart]);

  const removeItem = async (itemId: string) => {
    setSuccess("");
    setError("");
    setBusyItemId(itemId);
    try {
      setCart((prev) => {
        if (!prev) return prev;
        const newItems = prev.items.filter((item) => item.ref_id !== itemId && item.item_id !== itemId);
        return {
          ...prev,
          items: newItems,
          total_items: newItems.length,
        };
      });
      await buyerApi.removeCartItem(itemId);
      setSuccess("Item removed from cart.");
      window.dispatchEvent(new CustomEvent("buyer:cart-updated"));
      await loadCart(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to remove item.");
      await loadCart(false);
    } finally {
      setBusyItemId(null);
    }
  };

  const updateQuantity = async (itemId: string, quantity: number) => {
    setSuccess("");
    setError("");
    setBusyItemId(itemId);
    try {
      setCart((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.ref_id === itemId || item.item_id === itemId
              ? { ...item, order_item_quantity: quantity }
              : item,
          ),
        };
      });
      await buyerApi.updateCartItemQuantity(itemId, quantity);
      window.dispatchEvent(new CustomEvent("buyer:cart-updated"));
      await loadCart(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update quantity.");
      await loadCart(false);
    } finally {
      setBusyItemId(null);
    }
  };

  const cartItems = cart?.items ?? [];
  const productItems = cartItems.filter((item) => (item.product_or_service ?? item.item_type) === "product");
  const availableProductItems = productItems.filter((item) => item.is_available !== false);
  const serviceItems = cartItems.filter((item) => (item.product_or_service ?? item.item_type) === "service");
  const productTotal = availableProductItems.reduce((sum, item) => sum + (item.order_item_price ?? 0) * item.order_item_quantity, 0);
  const currency = cart?.currency ?? "INR";

  // Products-only checkout — passes productsOnly flag so checkout filters out services
  const handleProductsCheckout = () => {
    if (availableProductItems.length === 0) {
      setError("No available products to checkout. Please remove discontinued items.");
      return;
    }
    router.push("/checkout?productsOnly=true");
  };

  // Service booking modal confirmed → navigate to checkout in booking mode
  const handleBookingConfirmed = (item: BuyerCartItem, data: BookingFormData) => {
    setBookingItem(null);

    void (async () => {
      let provider_id = "";
      let seller_id = "";

      try {
        const service = await getServiceById(item.item_id);
        provider_id = service?.provider_id ?? "";
        seller_id = service?.seller_id ?? "";
      } catch {
        // Best-effort enrichment only; checkout has its own fallback resolution.
      }

      const params = new URLSearchParams({
        bookingMode: "true",
        fromCart: "true",
        cart_item_id: item.ref_id,
        service_id: item.item_id,
        provider_id,
        seller_id,
        service_name: item.order_item_name,
        thumbnail: item.order_item_thumbnail ?? "",
        service_price: String(data.planPrice || item.order_item_price || 0),
        currency: item.order_item_currency ?? "USD",
        planId: data.planId,
        planName: data.planName,
        bookingDate: data.bookingDate,
        booking_date: data.bookingDate,
        timeSlot: data.timeSlot,
        time_slot: data.timeSlot,
        serviceType: data.serviceType,
        serviceLocation: data.serviceLocation,
        contactPhone: data.contactPhone,
        specialInstructions: data.specialInstructions,
      });
      router.push(`/checkout?${params.toString()}`);
    })();
  };

  return (
    <RequireAuth>
      <AccountPageShell title="My Cart" subtitle="Review your products and services before checkout.">
        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        {(!isLoading && cartItems.length === 0) ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
              <i className="fa-solid fa-cart-shopping text-2xl text-slate-400" />
            </div>
            <p className="text-base font-semibold text-slate-700">Your cart is empty</p>
            <p className="mt-1 text-sm text-slate-500">Browse products and services to add items.</p>
            <Link href="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark">
              <i className="fa-solid fa-bag-shopping" /> Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-6">

            {/* ── Products Section ── */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <i className="fa-solid fa-box text-primary" />
                  <h2 className="text-sm font-bold text-slate-900">Products</h2>
                  <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700">{isLoading ? "-" : productItems.length}</span>
                </div>
                {availableProductItems.length > 0 && !isLoading && (
                  <span className="text-xs font-semibold text-slate-600">Total: {currency} {productTotal.toFixed(2)}</span>
                )}
              </div>
              <div className="p-5">
                {/* Real-time Dynamic Notices */}
                {cart?.has_price_changes && (
                  <div className="mb-4 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                    <i className="fa-solid fa-circle-info text-amber-600 text-sm" />
                    <span>One or more items in your cart had a price update in the catalog. Current live prices are reflected.</span>
                  </div>
                )}
                {cart?.unavailable_count !== undefined && cart.unavailable_count > 0 && (
                  <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
                    <div className="flex items-center gap-2">
                      <i className="fa-solid fa-triangle-exclamation text-rose-600 text-sm" />
                      <span>{cart.unavailable_count} item{cart.unavailable_count > 1 ? 's' : ''} in your cart {cart.unavailable_count > 1 ? 'are' : 'is'} currently unavailable or discontinued.</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={async () => {
                        setIsSaving(true);
                        try {
                          await buyerApi.clearUnavailableCartItems();
                          setSuccess("Unavailable items removed from cart.");
                          await loadCart(false);
                        } catch (err) {
                          setError(err instanceof Error ? err.message : "Unable to remove unavailable items.");
                        } finally {
                          setIsSaving(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-50 transition"
                    >
                      {isSaving && <CircularSpinner sizeClass="h-3 w-3" colorClass="border-white" />}
                      <span>{isSaving ? "Removing..." : "Remove Unavailable"}</span>
                    </button>
                  </div>
                )}

                {isLoading ? (
                  <div className="mb-4">
                    <CartItemRowSkeleton />
                  </div>
                ) : productItems.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 py-4">No products in cart.</p>
                ) : (
                  <>
                    <div className="space-y-3 mb-4">
                      {productItems.map((item) => (
                        <CartItemRow
                          key={item.ref_id}
                          item={item}
                          isBusy={busyItemId === item.ref_id || isSaving}
                          onUpdateQuantity={(qty) => void updateQuantity(item.ref_id, qty)}
                          onRemove={() => void removeItem(item.ref_id)}
                        />
                      ))}
                    </div>
                    {/* Products Checkout Bar */}
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                      <div>
                        <p className="text-xs text-slate-500">{availableProductItems.reduce((s, i) => s + i.order_item_quantity, 0)} available item(s)</p>
                        <p className="text-base font-bold text-slate-900">{currency} {productTotal.toFixed(2)}</p>
                      </div>
                      <button
                        type="button"
                        disabled={availableProductItems.length === 0 || isSaving}
                        onClick={handleProductsCheckout}
                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-40"
                      >
                        {isSaving ? (
                          <CircularSpinner sizeClass="h-4 w-4" colorClass="border-white" label="Processing..." />
                        ) : (
                          <i className="fa-solid fa-lock text-xs" />
                        )}
                        {isSaving ? "Processing..." : "Checkout Products"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </section>

            {/* ── Services Section ── */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                <i className="fa-solid fa-calendar-check text-primary" />
                <h2 className="text-sm font-bold text-slate-900">Saved Services</h2>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700">{isLoading ? "-" : serviceItems.length}</span>
                <span className="ml-auto text-xs text-slate-500">Each service has its own checkout</span>
              </div>
              <div className="p-5">
                {isLoading ? (
                  <div className="mb-4">
                    <CartItemRowSkeleton />
                  </div>
                ) : serviceItems.length === 0 ? (
                  <p className="text-center text-sm text-slate-500 py-4">No services saved. Browse services to add.</p>
                ) : (
                  <div className="space-y-4">
                    {serviceItems.map((item) => (
                      <div key={item.ref_id} className="rounded-xl border border-amber-200 bg-amber-50/30">
                        <div className="flex items-center gap-3 p-4">
                          <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                            {item.order_item_thumbnail ? (
                              <Image
                                src={item.order_item_thumbnail}
                                alt={item.order_item_name}
                                fill
                                sizes="64px"
                                className="object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center">
                                <i className="fa-solid fa-calendar-check text-slate-400" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-800">Service</span>
                            <p className="mt-0.5 line-clamp-2 text-sm font-semibold text-slate-900">{item.order_item_name}</p>
                            <p className="mt-0.5 text-sm font-bold text-primary">
                              {item.order_item_currency ?? "USD"} {typeof item.order_item_price === "number" ? item.order_item_price.toFixed(2) : "0.00"}
                            </p>
                          </div>
                          <button type="button" disabled={busyItemId === item.ref_id || isSaving} onClick={() => void removeItem(item.ref_id)} className="rounded-lg border border-rose-200 bg-white px-2 py-1 text-[10px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">
                            Remove
                          </button>
                        </div>
                        <div className="border-t border-amber-200 bg-amber-50/60 px-4 py-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="text-xs text-slate-600">
                              <i className="fa-solid fa-circle-info mr-1 text-amber-500" />
                              Choose date, time &amp; details to book.
                            </p>
                            {/* Opens booking modal FIRST, then goes to checkout */}
                            <button
                              type="button"
                              onClick={() => setBookingItem(item)}
                              className="inline-flex flex-shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition shadow-xs hover:brightness-105 active:scale-98"
                            >
                              <i className="fa-solid fa-calendar-check text-[10px]" />
                              Book &amp; Checkout
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

          </div>
        )}
      </AccountPageShell>

      {/* ServiceBookingModal */}
      {bookingItem && (
        <ServiceBookingModal
          serviceName={bookingItem.order_item_name}
          servicePrice={bookingItem.order_item_price ?? 0}
          serviceCurrency={bookingItem.order_item_currency ?? "USD"}
          serviceThumbnail={bookingItem.order_item_thumbnail ?? undefined}
          plans={buildDefaultBookingPlans(bookingItem.order_item_price ?? 0, bookingItem.order_item_currency ?? "USD")}
          availableTimeSlots={[]}
          onClose={() => setBookingItem(null)}
          onConfirm={(data: BookingFormData) => handleBookingConfirmed(bookingItem, data)}
        />
      )}
    </RequireAuth>
  );
}
