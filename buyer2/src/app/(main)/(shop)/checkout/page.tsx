"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { CheckoutSkeleton, SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { getProductById } from "@/lib/productData";
import { getServiceById } from "@/lib/serviceData";
import { buyerApi } from "@/services/api";
import type { BuyerAddress, BuyerCartItem } from "@/types/account";

// ─── Types ────────────────────────────────────────────────────────────────────
type PaymentMethod = "card" | "upi" | "net_banking" | "wallet" | "cod";

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string; icon: string; description: string }[] = [
  { id: "card", label: "Credit / Debit Card", icon: "fa-solid fa-credit-card", description: "Visa, Mastercard, RuPay, Amex" },
  { id: "upi", label: "UPI", icon: "fa-solid fa-mobile-screen-button", description: "Google Pay, PhonePe, Paytm UPI" },
  { id: "net_banking", label: "Net Banking", icon: "fa-solid fa-building-columns", description: "All major banks supported" },
  { id: "wallet", label: "Wallet", icon: "fa-solid fa-wallet", description: "Paytm, Amazon Pay, Mobikwik" },
  { id: "cod", label: "Cash on Delivery", icon: "fa-solid fa-truck", description: "Pay when your order arrives" },
];

const BANKS = ["SBI", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Bank", "Bank of Baroda", "Punjab National Bank", "Canara Bank"];
const WALLETS = ["Paytm Wallet", "Amazon Pay", "Mobikwik", "Freecharge", "Airtel Money"];

async function resolveCartSellerId(items: BuyerCartItem[]): Promise<{ sellerId: string; shopId?: string }> {
  const productItems = items.filter((item) => (item.product_or_service ?? item.item_type ?? "product") === "product");

  if (productItems.length === 0) {
    return { sellerId: "" };
  }

  const resolved = await Promise.all(
    productItems.map(async (item) => {
      const product = await getProductById(item.item_id);
      const sellerId = String(product?.seller_id || product?.sellerId || product?.sellerUserId || product?.shop_id || product?.shopId || "").trim();
      const shopId = String(product?.shop_id || product?.shopId || "").trim();
      return { sellerId, shopId };
    }),
  );

  const uniqueSellerIds = Array.from(new Set(resolved.map((r) => r.sellerId).filter(Boolean)));

  if (uniqueSellerIds.length > 1) {
    throw new Error("Your cart contains products from multiple sellers. Please checkout each seller separately.");
  }

  const primary = resolved.find((r) => Boolean(r.sellerId));
  return {
    sellerId: uniqueSellerIds[0] || "",
    shopId: primary?.shopId || undefined,
  };
}

// ─── Component ───────────────────────────────────────────────────────────────
function CheckoutPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Buy-Now params
  const isBuyNow = searchParams?.get("buyNow") === "true";
  const buyNowProductId = searchParams?.get("product_id") ?? searchParams?.get("productId") ?? "";
  const buyNowTitle = searchParams?.get("product_name") ?? searchParams?.get("title") ?? "";
  const buyNowThumbnail = searchParams?.get("thumbnail") ?? "";
  const buyNowPrice = parseFloat(searchParams?.get("product_price") ?? searchParams?.get("price") ?? "0");
  const buyNowCurrency = searchParams?.get("currency") ?? "USD";
  const buyNowSellerId = searchParams?.get("seller_id") ?? searchParams?.get("sellerId") ?? "";

  // Booking mode params (from Book Now modal or cart service checkout)
  const isBookingMode = searchParams?.get("bookingMode") === "true";
  const fromCart = searchParams?.get("fromCart") === "true";
  // When coming from cart Products section — only show/process product items
  const productsOnly = searchParams?.get("productsOnly") === "true";
  const bServiceId = searchParams?.get("service_id") ?? searchParams?.get("serviceId") ?? "";
  const bProviderId = searchParams?.get("provider_id") ?? searchParams?.get("providerId") ?? "";
  const bSellerId = searchParams?.get("seller_id") ?? searchParams?.get("sellerId") ?? "";
  const bTitle = searchParams?.get("service_name") ?? searchParams?.get("title") ?? "";
  const bThumbnail = searchParams?.get("thumbnail") ?? "";
  const bPrice = parseFloat(searchParams?.get("service_price") ?? searchParams?.get("price") ?? "0");
  const bCurrency = searchParams?.get("currency") ?? "USD";
  const bPlanName = searchParams?.get("planName") ?? "";
  const bBookingDate = searchParams?.get("booking_date") ?? searchParams?.get("bookingDate") ?? "";
  const bTimeSlot = searchParams?.get("time_slot") ?? searchParams?.get("timeSlot") ?? "";
  const bServiceType = searchParams?.get("serviceType") ?? "";
  const bServiceLocation = searchParams?.get("serviceLocation") ?? "";
  const bContactPhone = searchParams?.get("contactPhone") ?? "";
  const bSpecialInstructions = searchParams?.get("specialInstructions") ?? "";
  const bCartItemId = searchParams?.get("cart_item_id") ?? searchParams?.get("cartItemId") ?? "";

  const [addresses, setAddresses] = useState<BuyerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [cartItems, setCartItems] = useState<BuyerCartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [cartCurrency, setCartCurrency] = useState("USD");

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");
  // Card fields
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");
  // UPI
  const [upiId, setUpiId] = useState("");
  // Net banking
  const [selectedBank, setSelectedBank] = useState("");
  // Wallet
  const [selectedWallet, setSelectedWallet] = useState("");

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Quick Add Address modal states
  const [isAddAddressModalOpen, setIsAddAddressModalOpen] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressModalError, setAddressModalError] = useState("");
  const [newAddressForm, setNewAddressForm] = useState({
    address_recipient_name: "",
    address_phone_number: "",
    address_line_1: "",
    address_line_2: "",
    address_city: "",
    address_state: "",
    address_country: "India",
    address_pin_code: "",
    address_is_default: true,
  });

  const handleQuickAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressModalError("");

    if (!newAddressForm.address_recipient_name.trim() || newAddressForm.address_recipient_name.trim().length < 2) {
      setAddressModalError("Please enter a recipient name (minimum 2 characters).");
      return;
    }
    const cleanPhone = newAddressForm.address_phone_number.trim();
    if (!/^\+?[1-9]\d{9,14}$/.test(cleanPhone)) {
      setAddressModalError("Please enter a valid phone number with country code (e.g. +919876543210).");
      return;
    }
    if (!newAddressForm.address_line_1.trim() || newAddressForm.address_line_1.trim().length < 3) {
      setAddressModalError("Please enter a valid address line 1.");
      return;
    }
    if (!newAddressForm.address_city.trim() || !newAddressForm.address_state.trim() || !newAddressForm.address_pin_code.trim()) {
      setAddressModalError("Please fill in City, State, and PIN / Postal Code.");
      return;
    }

    setIsSavingAddress(true);
    try {
      const response = await buyerApi.addAddress({
        address_recipient_name: newAddressForm.address_recipient_name.trim(),
        address_phone_number: cleanPhone,
        address_line_1: newAddressForm.address_line_1.trim(),
        address_line_2: newAddressForm.address_line_2.trim() || undefined,
        address_city: newAddressForm.address_city.trim(),
        address_state: newAddressForm.address_state.trim(),
        address_country: newAddressForm.address_country.trim() || "India",
        address_pin_code: newAddressForm.address_pin_code.trim(),
        address_is_default: Boolean(newAddressForm.address_is_default),
      });

      const added = response?.data?.item;
      if (added) {
        setAddresses((prev) => [added, ...prev]);
        setSelectedAddressId(added.address_id);
      } else {
        const addrRes = await buyerApi.getAddresses();
        const items = addrRes?.data?.items ?? [];
        setAddresses(items);
        if (items.length > 0) setSelectedAddressId(items[0].address_id);
      }

      setIsAddAddressModalOpen(false);
      setNewAddressForm({
        address_recipient_name: "",
        address_phone_number: "",
        address_line_1: "",
        address_line_2: "",
        address_city: "",
        address_state: "",
        address_country: "India",
        address_pin_code: "",
        address_is_default: true,
      });
    } catch (err: unknown) {
      setAddressModalError(err instanceof Error ? err.message : "Failed to save address.");
    } finally {
      setIsSavingAddress(false);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const addrRes = await buyerApi.getAddresses();
        const fetchedAddresses: BuyerAddress[] = addrRes?.data?.items ?? [];
        setAddresses(fetchedAddresses);
        const def = fetchedAddresses.find((a) => a.address_is_default) ?? fetchedAddresses[0];
        if (def) setSelectedAddressId(def.address_id);

        // Only load cart items for cart-based product checkout
        if (!isBuyNow && !isBookingMode) {
          const cartRes = await buyerApi.getCart();
          const cartData = cartRes?.data;
          // Filter to products only when coming from cart products section
          const allItems: BuyerCartItem[] = cartData?.items ?? [];
          const filtered = productsOnly
            ? allItems.filter((i) => (i.item_type === "product" || i.product_or_service === "product"))
            : allItems;
          const filteredTotal = filtered.reduce((sum, i) => sum + (i.order_item_price ?? 0) * i.order_item_quantity, 0);
          setCartItems(filtered);
          setCartTotal(filteredTotal);
          setCartCurrency(cartData?.currency ?? "USD");
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Failed to load checkout details";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchData();
  }, [isBuyNow, isBookingMode, productsOnly]);

  // Items shown in the summary panel
  const displayItems: { title: string; thumbnail?: string; quantity: number; unit_price: number; currency: string; item_id: string }[] =
    isBookingMode
      ? [{ title: bTitle, thumbnail: bThumbnail, quantity: 1, unit_price: bPrice, currency: bCurrency, item_id: bServiceId }]
      : isBuyNow
      ? [{ title: buyNowTitle, thumbnail: buyNowThumbnail, quantity: 1, unit_price: buyNowPrice, currency: buyNowCurrency, item_id: buyNowProductId }]
      : cartItems.map((i) => ({
          title: i.order_item_name,
          thumbnail: i.order_item_thumbnail ?? undefined,
          quantity: i.order_item_quantity,
          unit_price: i.order_item_price ?? 0,
          currency: i.order_item_currency ?? "USD",
          item_id: i.item_id,
        }));

  const orderTotal = isBookingMode ? bPrice : isBuyNow ? buyNowPrice : cartTotal;
  const orderCurrency = isBookingMode ? bCurrency : isBuyNow ? buyNowCurrency : cartCurrency;
  const cartSellerId = isBookingMode ? bSellerId : buyNowSellerId;

  const validatePayment = useCallback((): boolean => {
    if (paymentMethod === "card") {
      if (!cardNumber.replace(/\s/g, "") || !cardExpiry || !cardCvv || !cardName) {
        setError("Please fill all card details.");
        return false;
      }
    }
    if (paymentMethod === "upi") {
      if (!upiId || !upiId.includes("@")) {
        setError("Please enter a valid UPI ID (e.g. name@upi).");
        return false;
      }
    }
    if (paymentMethod === "net_banking" && !selectedBank) {
      setError("Please select a bank.");
      return false;
    }
    if (paymentMethod === "wallet" && !selectedWallet) {
      setError("Please select a wallet.");
      return false;
    }
    return true;
  }, [paymentMethod, cardNumber, cardExpiry, cardCvv, cardName, upiId, selectedBank, selectedWallet]);

  const handlePlaceOrder = async () => {
    setError("");
    if (!isBookingMode && !selectedAddressId) {
      setError("Please select a delivery address.");
      return;
    }
    if (!validatePayment()) return;

    setIsSubmitting(true);
    try {
      // ── Booking Mode: create a booking ──────────────────────────────────
      if (isBookingMode) {
        if (!bBookingDate || !bTimeSlot) {
          setError("Booking date and time slot are required.");
          setIsSubmitting(false);
          return;
        }

        let resolvedProviderId = bProviderId;
        let resolvedSellerId = bSellerId;
        if ((!resolvedProviderId || !resolvedSellerId) && bServiceId) {
          const service = await getServiceById(bServiceId);
          if (!resolvedProviderId) resolvedProviderId = service?.provider_id ?? "";
          if (!resolvedSellerId) resolvedSellerId = service?.seller_id ?? "";
        }

        if (!resolvedProviderId) {
          throw new Error("Unable to determine service provider for this booking. Please retry from the service details page.");
        }

        await buyerApi.createBooking({
          provider_id: resolvedProviderId,
          service_id: bServiceId,
          seller_id: resolvedSellerId || undefined,
          booking_date: bBookingDate,
          time_slot: bTimeSlot,
          price: bPrice,
          notes: [
            bPlanName ? `Package: ${bPlanName}` : "",
            bServiceType ? `Type: ${bServiceType}` : "",
            bServiceLocation ? `Location: ${bServiceLocation}` : "",
            bContactPhone ? `Contact: ${bContactPhone}` : "",
            bSpecialInstructions ? `Notes: ${bSpecialInstructions}` : "",
          ].filter(Boolean).join(" | "),
        });
        // Remove from cart if came from cart
        if (fromCart && bCartItemId) {
          try { await buyerApi.removeCartItem(bCartItemId); } catch { /* non-critical */ }
        }
        router.push("/bookings?placed=1");
        return;
      }

      // ── Product / Buy-Now order ─────────────────────────────────────────
      let resolvedSellerId = cartSellerId;
      let resolvedShopId: string | undefined = undefined;

      if (isBuyNow) {
        resolvedSellerId = buyNowSellerId;
      } else if (!isBookingMode) {
        const cartSellerInfo = await resolveCartSellerId(cartItems);
        resolvedSellerId = cartSellerId || cartSellerInfo.sellerId;
        resolvedShopId = cartSellerInfo.shopId;
      }

      if (!resolvedSellerId) {
        throw new Error("Unable to determine the seller for this order. Please re-open checkout from the product page.");
      }

      const orderPayload: Record<string, unknown> = {
        address_id: selectedAddressId,
        seller_id: resolvedSellerId,
        order_payment_method: paymentMethod,
      };

      if (resolvedShopId) {
        orderPayload.shop_id = resolvedShopId;
      }

      if (isBuyNow) {
        orderPayload.buy_now_item = {
          item_id: buyNowProductId,
          item_type: "product",
          order_item_name: buyNowTitle,
          order_item_thumbnail: buyNowThumbnail,
          order_item_quantity: 1,
          order_item_price: buyNowPrice,
          order_item_currency: buyNowCurrency,
        };
        if (buyNowSellerId) {
          orderPayload.seller_id = buyNowSellerId;
        }
      } else {
        orderPayload.cart_item_ids = cartItems.map((item) => item.ref_id || item.item_id);
      }

      await buyerApi.createOrder(orderPayload);
      router.push("/orders?placed=1");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Order placement failed. Please try again.";
      setError(message);
      setIsSubmitting(false);
    }
  };

  const formatCard = (val: string) =>
    val
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(.{4})/g, "$1 ")
      .trim();

  const formatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const codFee = paymentMethod === "cod" ? Math.max(40, Math.round(orderTotal * 0.02)) : 0;
  const finalTotal = orderTotal + codFee;

  return (
    <RequireAuth>
      <AccountPageShell title="Checkout" subtitle="Review your order and complete your purchase securely.">
        <ResponseAlert message={error} variant="error" className="mb-4" />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            {/* ── Left Column ─────────────────── */}
            <div className="space-y-5 lg:col-span-3">

              {/* Shipping Address or Appointment Schedule */}
              {isBookingMode ? (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                    <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                      <i className="fa-solid fa-calendar-check text-primary" />
                      Appointment Schedule
                    </h2>
                  </div>
                  <div className="p-5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Appointment Date</p>
                        <p className="mt-1 font-bold text-slate-900 flex items-center gap-2">
                          <i className="fa-regular fa-calendar text-primary" />
                          {bBookingDate ? new Date(bBookingDate).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }) : "Not specified"}
                        </p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Time Slot</p>
                        <p className="mt-1 font-bold text-slate-900 flex items-center gap-2">
                          <i className="fa-regular fa-clock text-primary" />
                          {bTimeSlot || "Not specified"}
                        </p>
                      </div>
                    </div>
                    {bPlanName && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
                        <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Package / Plan</p>
                        <p className="mt-0.5 font-semibold text-slate-800">{bPlanName}</p>
                      </div>
                    )}
                    {(bServiceLocation || bContactPhone || bSpecialInstructions) && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1 text-slate-600">
                        {bServiceLocation && <p><strong className="text-slate-800">Location:</strong> {bServiceLocation}</p>}
                        {bContactPhone && <p><strong className="text-slate-800">Contact:</strong> {bContactPhone}</p>}
                        {bSpecialInstructions && <p><strong className="text-slate-800">Instructions:</strong> {bSpecialInstructions}</p>}
                      </div>
                    )}
                  </div>
                </section>
              ) : (
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                      <i className="fa-solid fa-location-dot text-primary" />
                      Delivery Address
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsAddAddressModalOpen(true)}
                      className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                    >
                      <i className="fa-solid fa-plus" />
                      Add New Address
                    </button>
                  </div>
                  <div className="p-5">
                    {isLoading ? (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                          <SkeletonBlock rounded="md" className="h-4 w-1/4" />
                          <SkeletonBlock rounded="md" className="h-3 w-1/6" />
                          <SkeletonBlock rounded="md" className="h-4 w-3/4" />
                        </div>
                      </div>
                    ) : addresses.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center">
                        <i className="fa-solid fa-location-dot mb-3 text-2xl text-slate-300" />
                        <p className="text-sm text-slate-500">No delivery addresses found.</p>
                        <button
                          type="button"
                          onClick={() => setIsAddAddressModalOpen(true)}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-dark-bg hover:opacity-90 transition"
                        >
                          <i className="fa-solid fa-plus" />
                          Add Delivery Address
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {addresses.map((addr) => (
                          <label
                            key={addr.address_id}
                            htmlFor={`addr-${addr.address_id}`}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-all ${
                              selectedAddressId === addr.address_id
                                ? "border-primary bg-orange-50 shadow-sm"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              id={`addr-${addr.address_id}`}
                              type="radio"
                              name="address"
                              className="mt-1 accent-primary"
                              checked={selectedAddressId === addr.address_id}
                              onChange={() => setSelectedAddressId(addr.address_id)}
                            />
                            <div className="flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-slate-900">{addr.address_recipient_name}</p>
                                {addr.address_is_default && (
                                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-xs text-slate-500">{addr.address_phone_number}</p>
                              <p className="mt-1 text-xs text-slate-600">
                                {addr.address_line_1}{addr.address_line_2 ? `, ${addr.address_line_2}` : ""}, {addr.address_city}, {addr.address_state} – {addr.address_pin_code}, {addr.address_country}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Payment Method */}
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                  <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                    <i className="fa-solid fa-shield-halved text-primary" />
                    Payment Method
                  </h2>
                </div>
                <div className="p-5 space-y-3">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <label
                      key={opt.id}
                      htmlFor={`pay-${opt.id}`}
                      className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition-all ${
                        paymentMethod === opt.id
                          ? "border-primary bg-orange-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        id={`pay-${opt.id}`}
                        type="radio"
                        name="payment"
                        className="accent-primary"
                        checked={paymentMethod === opt.id}
                        disabled={isLoading || isSubmitting}
                        onChange={() => { setPaymentMethod(opt.id); setError(""); }}
                      />
                      <i className={`${opt.icon} w-5 text-center text-base ${paymentMethod === opt.id ? "text-primary" : "text-slate-500"}`} />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">{opt.label}</p>
                        <p className="text-xs text-slate-500">{opt.description}</p>
                      </div>
                      {paymentMethod === opt.id && (
                        <i className="fa-solid fa-circle-check text-primary" />
                      )}
                    </label>
                  ))}

                  {/* Dynamic fields per method */}
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    {paymentMethod === "card" && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Card Details</p>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">Card Number</label>
                          <input
                            type="text"
                            placeholder="1234 5678 9012 3456"
                            maxLength={19}
                            value={cardNumber}
                            onChange={(e) => setCardNumber(formatCard(e.target.value))}
                            disabled={isLoading || isSubmitting}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">Expiry (MM/YY)</label>
                            <input
                              type="text"
                              placeholder="MM/YY"
                              maxLength={5}
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                              disabled={isLoading || isSubmitting}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-medium text-slate-700">CVV</label>
                            <input
                              type="password"
                              placeholder="•••"
                              maxLength={4}
                              value={cardCvv}
                              onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, "").slice(0, 4))}
                              disabled={isLoading || isSubmitting}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">Cardholder Name</label>
                          <input
                            type="text"
                            placeholder="Name on card"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value)}
                            disabled={isLoading || isSubmitting}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <i className="fa-solid fa-lock text-emerald-500" />
                          Your card data is encrypted and secure.
                        </div>
                      </div>
                    )}

                    {paymentMethod === "upi" && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">UPI Details</p>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-slate-700">UPI ID</label>
                          <input
                            type="text"
                            placeholder="yourname@upi"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            disabled={isLoading || isSubmitting}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {["gpay", "phonepe", "paytm"].map((app) => (
                            <span key={app} className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                              {app === "gpay" ? "Google Pay" : app === "phonepe" ? "PhonePe" : "Paytm"}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMethod === "net_banking" && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Bank</p>
                        <select
                          value={selectedBank}
                          onChange={(e) => setSelectedBank(e.target.value)}
                          disabled={isLoading || isSubmitting}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                        >
                          <option value="">-- Choose your bank --</option>
                          {BANKS.map((b) => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {paymentMethod === "wallet" && (
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Wallet</p>
                        <div className="grid grid-cols-2 gap-2">
                          {WALLETS.map((w) => (
                            <label
                              key={w}
                              htmlFor={`wallet-${w}`}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs font-semibold transition ${
                                selectedWallet === w
                                  ? "border-primary bg-orange-50 text-primary"
                                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                              }`}
                            >
                              <input
                                id={`wallet-${w}`}
                                type="radio"
                                name="wallet"
                                className="accent-primary"
                                checked={selectedWallet === w}
                                disabled={isLoading || isSubmitting}
                                onChange={() => setSelectedWallet(w)}
                              />
                              {w}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {paymentMethod === "cod" && (
                      <div className="space-y-2">
                        <div className="flex items-start gap-3">
                          <i className="fa-solid fa-circle-info mt-0.5 text-amber-500" />
                          <div>
                            <p className="text-sm font-semibold text-slate-800">Cash on Delivery selected</p>
                            <p className="mt-1 text-xs text-slate-500">
                              Pay in cash when your order is delivered. A COD handling fee of{" "}
                              <span className="font-semibold text-slate-700">
                                {orderCurrency} {codFee.toFixed(2)}
                              </span>{" "}
                              will be added.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* ── Right Column — Order Summary ─── */}
            <div className="lg:col-span-2">
              <div className="sticky top-24 space-y-4">
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                    <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-slate-700">
                      <i className={`${isBookingMode ? "fa-solid fa-calendar-check" : "fa-solid fa-bag-shopping"} text-primary`} />
                      {isBookingMode ? "Booking Summary" : "Order Summary"}
                    </h2>
                  </div>

                  <div className="p-5">
                     {/* Items */}
                     {isLoading ? (
                       <div className="mb-4 space-y-3 pr-1">
                         <div className="flex items-center gap-3">
                           <SkeletonBlock rounded="lg" className="h-12 w-12 shrink-0" />
                           <div className="flex-1 space-y-1.5">
                             <SkeletonBlock rounded="md" className="h-3.5 w-2/3" />
                             <SkeletonBlock rounded="md" className="h-3 w-1/4" />
                           </div>
                           <SkeletonBlock rounded="md" className="h-3.5 w-12" />
                         </div>
                       </div>
                     ) : (
                       <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
                         {displayItems.map((item, idx) => (
                           <div key={`${item.item_id}-${idx}`} className="flex items-center gap-3">
                             {item.thumbnail ? (
                               <div className="relative h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                                 <Image src={item.thumbnail} alt={item.title} fill className="object-cover" sizes="48px" unoptimized />
                                </div>
                             ) : (
                               <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-100">
                                 <i className={`${isBookingMode ? "fa-solid fa-calendar-check" : "fa-solid fa-box"} text-slate-400`} />
                               </div>
                             )}
                             <div className="min-w-0 flex-1">
                               <p className="line-clamp-2 text-xs font-semibold text-slate-800">{item.title}</p>
                               <p className="text-xs text-slate-500">{isBookingMode ? "1 booking" : `Qty: ${item.quantity}`}</p>
                             </div>
                             <p className="flex-shrink-0 text-xs font-bold text-slate-900">
                               {item.currency} {(item.unit_price * item.quantity).toFixed(2)}
                             </p>
                           </div>
                         ))}
                       </div>
                     )}

                    {/* Booking details card */}
                    {isBookingMode && (bBookingDate || bTimeSlot) && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-violet-200 bg-violet-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-violet-600">Booking Details</p>
                        {bPlanName && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Package</span>
                            <span className="font-semibold text-slate-800">{bPlanName}</span>
                          </div>
                        )}
                        {bBookingDate && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Date</span>
                            <span className="font-semibold text-slate-800">{bBookingDate}</span>
                          </div>
                        )}
                        {bTimeSlot && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Time</span>
                            <span className="font-semibold text-slate-800">{bTimeSlot}</span>
                          </div>
                        )}
                        {bServiceType && (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Type</span>
                            <span className="font-semibold capitalize text-slate-800">{bServiceType.replace(/_/g, " ")}</span>
                          </div>
                        )}
                        {bServiceLocation && bServiceLocation !== "Online" && (
                          <div className="flex items-start justify-between gap-2 text-xs">
                            <span className="flex-shrink-0 text-slate-500">Location</span>
                            <span className="text-right font-semibold text-slate-800">{bServiceLocation}</span>
                          </div>
                        )}
                      </div>
                    )}

                     {/* Totals */}
                     <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                       <div className="flex justify-between text-xs text-slate-600">
                         <span>Subtotal</span>
                         {isLoading ? (
                           <span className="h-3 w-16 rounded bg-slate-200 animate-pulse" />
                         ) : (
                           <span>{orderCurrency} {orderTotal.toFixed(2)}</span>
                         )}
                       </div>
                       <div className="flex justify-between text-xs text-slate-600">
                         <span>{isBookingMode ? "Service Fee" : "Shipping"}</span>
                         <span className="text-emerald-600 font-semibold">Free</span>
                       </div>
                       {codFee > 0 && (
                         <div className="flex justify-between text-xs text-amber-700">
                           <span>COD Fee</span>
                           <span>+ {orderCurrency} {codFee.toFixed(2)}</span>
                         </div>
                       )}
                       <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                         <span>Total</span>
                         {isLoading ? (
                           <span className="h-4.5 w-20 rounded bg-slate-200 animate-pulse" />
                         ) : (
                           <span>{orderCurrency} {finalTotal.toFixed(2)}</span>
                         )}
                       </div>
                     </div>

                    {/* Place Order / Confirm Booking Button */}
                    <button
                      type="button"
                      onClick={handlePlaceOrder}
                      disabled={isLoading || isSubmitting || addresses.length === 0 || (!isBuyNow && !isBookingMode && cartItems.length === 0)}
                      className="mt-5 w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Loading Checkout…
                        </span>
                      ) : isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Processing…
                        </span>
                      ) : isBookingMode ? (
                        <>
                          <i className="fa-solid fa-calendar-check mr-2" />
                          Confirm Booking — {orderCurrency} {finalTotal.toFixed(2)}
                        </>
                      ) : paymentMethod === "cod" ? (
                        <>
                          <i className="fa-solid fa-truck mr-2" />
                          Place Order (COD)
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-lock mr-2" />
                          Pay {orderCurrency} {finalTotal.toFixed(2)}
                        </>
                      )}
                    </button>

                    <p className="mt-3 text-center text-[11px] text-slate-400">
                      <i className="fa-solid fa-shield-halved mr-1 text-emerald-500" />
                      Secured by 256-bit SSL encryption
                    </p>
                  </div>
                </section>
              </div>
            </div>
          </div>

        {/* Quick Add Address Modal */}
        {isAddAddressModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <i className="fa-solid fa-location-dot text-primary" />
                  Add Delivery Address
                </h3>
                <button
                  type="button"
                  onClick={() => setIsAddAddressModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                >
                  <i className="fa-solid fa-xmark text-lg" />
                </button>
              </div>

              {addressModalError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs font-semibold text-rose-700">
                  {addressModalError}
                </div>
              )}

              <form onSubmit={handleQuickAddAddress} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Recipient Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={newAddressForm.address_recipient_name}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({ ...p, address_recipient_name: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+919876543210"
                      value={newAddressForm.address_phone_number}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({ ...p, address_phone_number: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Street Address / Flat / Building *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="House / Flat no., Building, Street"
                    value={newAddressForm.address_line_1}
                    onChange={(e) =>
                      setNewAddressForm((p) => ({ ...p, address_line_1: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Area / Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Near City Center / Sector 5"
                    value={newAddressForm.address_line_2}
                    onChange={(e) =>
                      setNewAddressForm((p) => ({ ...p, address_line_2: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mumbai"
                      value={newAddressForm.address_city}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({ ...p, address_city: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Maharashtra"
                      value={newAddressForm.address_state}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({ ...p, address_state: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                      Postal Code *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 400001"
                      value={newAddressForm.address_pin_code}
                      onChange={(e) =>
                        setNewAddressForm((p) => ({ ...p, address_pin_code: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddAddressModalOpen(false)}
                    className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingAddress}
                    className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-dark-bg hover:opacity-90 transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSavingAddress ? (
                      <>
                        <i className="fa-solid fa-circle-notch animate-spin" />
                        Saving Address...
                      </>
                    ) : (
                      <>
                        <i className="fa-solid fa-check" />
                        Save & Use Address
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <AccountPageShell title="Checkout" subtitle="Review your order and complete your purchase securely.">
          <CheckoutSkeleton />
        </AccountPageShell>
      }
    >
      <CheckoutPageContent />
    </Suspense>
  );
}

