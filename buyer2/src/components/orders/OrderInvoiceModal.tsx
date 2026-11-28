"use client";

import React, { memo, useCallback, useEffect, useMemo, useRef } from "react";
import type { BuyerOrder } from "@/types/account";
import type { ShopData } from "@/types/shop";
import { OpenedTradeLogo } from "@/components/ui/OpenedTradeLogo";
import { AppIcon } from "@/components/ui/AppIcon";

interface OrderInvoiceModalProps {
  order: BuyerOrder;
  shop?: ShopData | null;
  onClose: () => void;
}

export const OrderInvoiceModal = memo(function OrderInvoiceModal({ order, shop, onClose }: OrderInvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const rawId = String(order.order_id || "");
  const currency = order.order_items[0]?.order_item_currency || "INR";

  const orderYear = order.order_created_at ? new Date(order.order_created_at).getFullYear() : 2026;

  // Real or deterministic invoice reference derived from order
  const invoiceNumber =
    order.invoice_id ||
    order.invoiceId ||
    `INV-${orderYear}-${rawId.slice(0, 8).toUpperCase()}`;

  // Public order number (canonical or fallback formatted)
  const publicOrderNumber =
    order.order_number ||
    (rawId
      ? rawId.startsWith("OT-")
        ? rawId
        : `OT-${orderYear}-${rawId.slice(0, 8).toUpperCase()}`
      : "—");

  const formatCurrency = (val: number | string | undefined | null) => {
    const num = Number(val || 0);
    return `${currency} ${num.toFixed(2)}`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return "—";
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  // Accurate Financial Calculations from Real Order Data
  const subtotal = useMemo(
    () =>
      order.order_items.reduce(
        (sum, item) =>
          sum +
          (Number(item.order_item_total_amount) ||
            Number(item.order_item_price) * Number(item.order_item_quantity)),
        0,
      ),
    [order.order_items],
  );
  const totalAmount = Number(order.order_total_amount) || subtotal;

  const explicitShipping = Number(order.shipping_fee ?? order.shippingFee);
  const shippingFee =
    !isNaN(explicitShipping) && explicitShipping >= 0
      ? explicitShipping
      : totalAmount > subtotal
      ? totalAmount - subtotal
      : 0;

  const explicitTax = Number(order.tax_amount ?? order.taxAmount);
  const taxAmount = !isNaN(explicitTax) && explicitTax > 0 ? explicitTax : null;

  // Merchant Information from Real Shop Entity
  const merchantName =
    shop?.shop_name ||
    order.shop_name ||
    order.seller_name ||
    order.sellerName ||
    (order.seller_id ? `Merchant #${order.seller_id.slice(0, 8).toUpperCase()}` : "Marketplace Merchant");

  const merchantAddressLines = useMemo(
    () =>
      [
        shop?.shop_address || shop?.contact?.address,
        [shop?.shop_city || shop?.contact?.city, shop?.shop_state || shop?.contact?.state]
          .filter(Boolean)
          .join(", "),
        shop?.shop_pin_code ? `PIN: ${shop.shop_pin_code}` : null,
        shop?.shop_country || shop?.contact?.country,
      ].filter(Boolean),
    [shop?.contact, shop?.shop_address, shop?.shop_city, shop?.shop_country, shop?.shop_pin_code, shop?.shop_state],
  );

  const merchantContact =
    shop?.contact?.email ||
    shop?.contact?.phone;

  const merchantTaxId =
    shop?.business?.taxId ||
    shop?.business?.registration;

  // Customer / Shipping Information from Order
  const shippingAddr = order.order_shipping_address;
  const customerName =
    shippingAddr?.address_recipient_name ||
    order.buyer_name ||
    order.buyerName ||
    "Valued Customer";

  const customerStreet = [
    shippingAddr?.address_line_1,
    shippingAddr?.address_line_2,
  ]
    .filter(Boolean)
    .join(", ");

  const customerCityStatePin = [
    shippingAddr?.address_city,
    shippingAddr?.address_state,
    shippingAddr?.address_pin_code ? `PIN: ${shippingAddr.address_pin_code}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const customerCountry = shippingAddr?.address_country || "";
  const customerPhone =
    shippingAddr?.address_phone_number ||
    order.buyer_phone ||
    order.buyerPhone ||
    "";

  // Payment Status
  const paymentStatus = String(order.order_payment_status || "pending").toLowerCase();
  const paymentMethod = String(order.order_payment_method || "Online Payment").replace(/_/g, " ");
  const isPaid = paymentStatus === "paid";
  const isCod = paymentMethod.toLowerCase().includes("cod") || paymentMethod.toLowerCase().includes("cash");

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleBackdropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.target === e.currentTarget) {
        onClose();
      }
    },
    [onClose],
  );

  return (
    <>
      {/* Global Print Stylesheet specifically for spotless A4 invoice print output */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #openedtrade-invoice-sheet,
          #openedtrade-invoice-sheet * {
            visibility: visible !important;
          }
          #openedtrade-invoice-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 24px !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            background: #ffffff !important;
            color: #0f172a !important;
            z-index: 999999 !important;
          }
          .invoice-no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        onClick={handleBackdropClick}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-sm animate-fade-in"
      >
        <div className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200 flex flex-col">
          {/* Header Action Bar */}
          <div className="invoice-no-print flex items-center justify-between border-b border-slate-200 bg-slate-50/90 px-6 py-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <AppIcon name="file-invoice" className="text-base" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Commercial Tax Invoice</h3>
                <p className="text-[11px] font-mono text-slate-500">{invoiceNumber}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 transition cursor-pointer"
                title="Print or Save as PDF"
              >
                <AppIcon name="print" className="text-slate-500" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
                title="Close"
              >
                <AppIcon name="xmark" className="text-sm" />
              </button>
            </div>
          </div>

          {/* Scrollable Printable Invoice Content */}
          <div className="overflow-y-auto p-4 sm:p-8 flex-1 bg-slate-100/50">
            <div
              id="openedtrade-invoice-sheet"
              ref={invoiceRef}
              className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm text-slate-900"
            >
              {/* Brand & Invoice Details Row */}
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <OpenedTradeLogo size="sm" />
                  </div>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-primary">
                    Tax Invoice &amp; Packaging Slip
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Official Marketplace Bill of Supply
                  </p>
                </div>

                <div className="text-left sm:text-right space-y-1">
                  <div className="inline-block rounded-md bg-slate-100 px-2.5 py-1 text-xs font-mono font-bold text-slate-800">
                    {invoiceNumber}
                  </div>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Invoice Date:</span>{" "}
                    {formatDate(order.order_created_at)}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Order ID:</span>{" "}
                    <span className="font-mono text-slate-800">{publicOrderNumber}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Order Placed:</span>{" "}
                    {formatDateTime(order.order_created_at)}
                  </p>
                </div>
              </div>

              {/* Status Ribbon */}
              <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Payment Status:
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                      isPaid
                        ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                        : isCod
                        ? "bg-amber-100 text-amber-800 border border-amber-200"
                        : "bg-slate-200 text-slate-800"
                    }`}
                  >
                    <AppIcon
                      name={`fa-solid ${
                        isPaid ? "fa-circle-check" : isCod ? "fa-hand-holding-dollar" : "fa-clock"
                      } text-[10px]`} />
                    {isPaid ? "Paid" : isCod ? "Cash on Delivery" : order.order_payment_status || "Pending"}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="font-semibold text-slate-500">Method:</span>
                  <span className="capitalize font-semibold text-slate-800">{paymentMethod}</span>
                  {" · "}
                  <span className="font-semibold text-slate-500">Fulfillment:</span>
                  <span className="capitalize font-semibold text-slate-800">
                    {order.order_status?.replace(/_/g, " ")}
                  </span>
                </div>
              </div>

              {/* Parties Section (Supplier & Customer) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-slate-200 pb-6 text-xs">
                {/* Sold By */}
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                    Sold By / Merchant
                  </p>
                  <p className="text-sm font-bold text-slate-900">{merchantName}</p>
                  {order.seller_id && (
                    <p className="text-slate-600">
                      Merchant ID: <span className="font-mono text-slate-800">{order.seller_id}</span>
                    </p>
                  )}
                  {merchantAddressLines.length > 0 ? (
                    merchantAddressLines.map((line, idx) => (
                      <p key={idx} className="text-slate-600">
                        {line}
                      </p>
                    ))
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">
                      Registered merchant on Opened Trade Platform
                    </p>
                  )}
                  {merchantContact && (
                    <p className="text-slate-600">
                      Contact: <span className="text-slate-800 font-medium">{merchantContact}</span>
                    </p>
                  )}
                  {merchantTaxId ? (
                    <p className="text-slate-500 pt-0.5">
                      GSTIN / Tax ID:{" "}
                      <span className="font-mono font-medium text-slate-700">{merchantTaxId}</span>
                    </p>
                  ) : (
                    <p className="text-slate-400 pt-0.5 text-[11px]">
                      GST / Tax Status:{" "}
                      <span className="text-slate-600 font-medium">Unregistered / Composition Scheme</span>
                    </p>
                  )}
                </div>

                {/* Bill To & Ship To */}
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Billed &amp; Shipped To
                  </p>
                  <p className="text-sm font-bold text-slate-900">{customerName}</p>
                  {customerStreet ? (
                    <p className="text-slate-600">{customerStreet}</p>
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">Address on file</p>
                  )}
                  {customerCityStatePin && <p className="text-slate-600">{customerCityStatePin}</p>}
                  {customerCountry && <p className="text-slate-600">{customerCountry}</p>}
                  {customerPhone && (
                    <p className="text-slate-500 pt-1">
                      Phone: <span className="font-semibold text-slate-700">{customerPhone}</span>
                    </p>
                  )}
                  {order.delivery_id && (
                    <p className="text-slate-500 pt-0.5">
                      Delivery Ref: <span className="font-mono text-slate-700">{order.delivery_id}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Items Table */}
              <div className="mt-6 overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold text-center w-10">#</th>
                      <th className="py-2.5 px-3 font-semibold">Description</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-semibold text-center w-14">Qty</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {order.order_items.map((item, idx) => {
                      const title = item.order_item_name || `Item #${idx + 1}`;
                      const sku = (item as { sku?: string; sku_code?: string }).sku || (item as { sku?: string; sku_code?: string }).sku_code;
                      const refId = item.product_id;
                      const price = Number(item.order_item_price) || 0;
                      const qty = Number(item.order_item_quantity) || 1;
                      const lineTotal =
                        Number(item.order_item_total_amount) || price * qty;

                      return (
                        <tr key={item.order_item_id || idx} className="hover:bg-slate-50/50">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono text-[11px]">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-900">{title}</p>
                            {sku ? (
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">SKU: {sku}</p>
                            ) : refId ? (
                              <p className="text-[10px] text-slate-400 font-mono mt-0.5">Item Ref: {refId}</p>
                            ) : null}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-slate-700">
                            {formatCurrency(price)}
                          </td>
                          <td className="py-3 px-3 text-center font-semibold text-slate-900">{qty}</td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                            {formatCurrency(lineTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals & Breakdown */}
              <div className="mt-6 flex flex-col sm:flex-row justify-between gap-6 border-b border-slate-200 pb-6">
                <div className="max-w-sm space-y-1.5 text-xs text-slate-500">
                  <p className="font-bold uppercase tracking-wider text-slate-700 text-[10px]">
                    Tax &amp; Terms
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    {taxAmount !== null
                      ? `Applicable Taxes: ${formatCurrency(taxAmount)}`
                      : "Applicable taxes are included in individual item prices."}
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    Transactions are covered under Opened Trade Buyer Protection Guarantee.
                  </p>
                </div>

                <div className="w-full sm:w-64 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal:</span>
                    <span className="font-mono font-medium text-slate-900">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping Charges:</span>
                    <span className="font-mono font-medium text-slate-900">
                      {shippingFee > 0 ? formatCurrency(shippingFee) : "FREE"}
                    </span>
                  </div>
                  {taxAmount !== null && (
                    <div className="flex justify-between text-slate-600">
                      <span>Taxes:</span>
                      <span className="font-mono font-medium text-slate-900">{formatCurrency(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Grand Total:</span>
                    <span className="text-base font-extrabold text-primary font-mono">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Invoice Footer / Signatory */}
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-slate-700">
                    Thank you for shopping on Opened Trade!
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Computer-generated electronic commercial tax invoice.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-600 text-[11px] font-bold">
                    <AppIcon name="stamp" />
                    <span>Digitally Verified</span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-0.5">Opened Trade Authenticated Document</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
});

OrderInvoiceModal.displayName = "OrderInvoiceModal";

export default OrderInvoiceModal;
