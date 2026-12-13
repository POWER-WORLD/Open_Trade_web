'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  FileText,
  Printer,
  X,
  CheckCircle,
  Clock,
  Banknote,
  Copy,
  Check,
  ShieldCheck,
  Building,
  MapPin,
  Package,
} from 'lucide-react';

export interface InvoiceOrderData {
  id?: string | number;
  order_id?: string | number;
  orderNumber?: string;
  order_number?: string;
  invoiceId?: string | number;
  invoice_id?: string | number;
  createdAt?: string;
  created_at?: string;
  order_created_at?: string;
  totalAmount?: number | string;
  total_amount?: number | string;
  order_total_amount?: number | string;
  subtotalAmount?: number | string;
  subtotal_amount?: number | string;
  taxAmount?: number | string;
  tax_amount?: number | string;
  shippingFee?: number | string;
  shipping_fee?: number | string;
  status?: string;
  order_status?: string;
  paymentMethod?: string;
  payment_method?: string;
  order_payment_method?: string;
  paymentStatus?: string;
  payment_status?: string;
  order_payment_status?: string;
  deliveryStatus?: string;
  delivery_status?: string;
  order_shipping_status?: string;
  trackingNumber?: string;
  trackingId?: string;
  shippingProvider?: string;
  buyerName?: string;
  buyer_name?: string;
  buyer_full_name?: string;
  buyerPhone?: string;
  buyer_phone?: string;
  buyer_phone_number?: string;
  buyerEmail?: string;
  buyer_email?: string;
  seller_id?: string | number;
  shop_id?: string | number;
  sellerName?: string;
  shopName?: string;
  shopAddress?: string;
  shopEmail?: string;
  shopPhone?: string;
  gstTaxId?: string;
  taxId?: string;
  address?: Record<string, any> | null;
  shippingAddress?: Record<string, any> | null;
  billingAddress?: Record<string, any> | null;
  items?: any[];
  order_items?: any[];
}

interface OrderInvoiceModalProps {
  order: InvoiceOrderData;
  currentUser?: any;
  onClose: () => void;
  sellerBusinessName?: string;
  sellerAddress?: string;
  sellerGstin?: string;
}

export const OrderInvoiceModal: React.FC<OrderInvoiceModalProps> = ({
  order,
  currentUser,
  onClose,
  sellerBusinessName,
  sellerAddress,
  sellerGstin,
}) => {
  const [copied, setCopied] = useState(false);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const rawId = String(order.id || order.order_id || '');
  const rawDate = order.createdAt || order.order_created_at || order.created_at || '';
  const rawNumber = String(order.orderNumber || order.order_number || '');

  // Deterministic or real invoice number
  const invoiceNumber = String(
    order.invoiceId ||
      order.invoice_id ||
      `INV-${new Date(rawDate || Date.now()).getFullYear()}-${(rawId || 'DOC').slice(0, 8).toUpperCase()}`
  );

  // Deterministic or real public order reference
  const publicOrderNumber =
    rawNumber ||
    (rawId
      ? rawId.startsWith('OT-')
        ? rawId
        : `OT-${new Date(rawDate || Date.now()).getFullYear()}-${rawId.slice(0, 8).toUpperCase()}`
      : '—');

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Standardize Line Items
  const rawItems =
    Array.isArray(order.items) && order.items.length > 0
      ? order.items
      : Array.isArray(order.order_items)
      ? order.order_items
      : [];

  const normalizedItems = rawItems.map((item: any, idx: number) => {
    const title =
      item.title ||
      item.product_name ||
      item.order_item_name ||
      item.name ||
      `Item #${idx + 1}`;
    const sku = item.sku || item.sku_code || null;
    const refId = item.product_id ? String(item.product_id) : null;
    const quantity = Number(item.quantity || item.order_item_quantity || item.qty || 1);
    const price = Number(item.price || item.unit_price || item.order_item_price || item.product_price || 0);
    const lineTotal = Number(
      item.totalPrice || item.total_price || item.order_item_total_amount || price * quantity
    );
    const currency = item.currency || item.order_item_currency || 'INR';

    return {
      title,
      sku,
      refId,
      quantity,
      price,
      lineTotal,
      currency,
    };
  });

  const currency = normalizedItems[0]?.currency || 'INR';

  const formatMoney = (val: number | string | undefined | null) => {
    const num = Number(val || 0);
    return `${currency} ${num.toFixed(2)}`;
  };

  // Financial Calculations from Real Order Data
  const calculatedSubtotal = normalizedItems.reduce((acc, item) => acc + item.lineTotal, 0);
  const totalAmount = Number(
    order.totalAmount || order.total_amount || order.order_total_amount || calculatedSubtotal
  );
  const subtotal = Number(order.subtotalAmount || order.subtotal_amount || calculatedSubtotal);

  const explicitShipping = Number(order.shippingFee ?? order.shipping_fee);
  const shippingFee =
    !isNaN(explicitShipping) && explicitShipping >= 0
      ? explicitShipping
      : totalAmount > subtotal
      ? totalAmount - subtotal
      : 0;

  const explicitTax = Number(order.taxAmount ?? order.tax_amount);
  const taxAmount = !isNaN(explicitTax) && explicitTax > 0 ? explicitTax : null;

  // Merchant Information from Real Context or Order
  const merchantName =
    sellerBusinessName ||
    order.shopName ||
    currentUser?.shop_name ||
    currentUser?.business_info?.business_name ||
    order.sellerName ||
    currentUser?.seller_full_name ||
    currentUser?.full_name ||
    (order.seller_id ? `Merchant #${String(order.seller_id).slice(0, 8).toUpperCase()}` : 'Merchant Store');

  const merchantId = String(
    order.seller_id || order.shop_id || currentUser?.seller_id || currentUser?.shop_id || ''
  );

  const merchantAddressLines = [
    sellerAddress ||
      order.shopAddress ||
      currentUser?.shop_address ||
      currentUser?.business_info?.address,
    [currentUser?.shop_city, currentUser?.shop_state].filter(Boolean).join(', '),
    currentUser?.shop_pin_code ? `PIN: ${currentUser.shop_pin_code}` : null,
    currentUser?.shop_country || null,
  ].filter(Boolean);

  const merchantEmail =
    order.shopEmail ||
    currentUser?.shop_email ||
    currentUser?.business_email ||
    currentUser?.business_info?.business_email ||
    currentUser?.email;

  const merchantPhone =
    order.shopPhone ||
    currentUser?.shop_phone_number ||
    currentUser?.business_phone ||
    currentUser?.business_info?.business_phone ||
    currentUser?.phone;

  const merchantTaxId =
    sellerGstin ||
    order.gstTaxId ||
    order.taxId ||
    (currentUser as any)?.gstTaxId ||
    (currentUser as any)?.taxId ||
    (currentUser as any)?.gstin ||
    currentUser?.business_info?.gstTaxId;

  // Customer / Recipient Address
  const addr =
    order.address ||
    order.shippingAddress ||
    (order as any).order_shipping_address ||
    {};

  const recipientName =
    order.buyerName ||
    order.buyer_name ||
    order.buyer_full_name ||
    addr.fullName ||
    addr.recipient_name ||
    addr.name ||
    addr.address_recipient_name ||
    'Valued Customer';

  const customerStreet = [
    addr.line1 || addr.address_line_1 || addr.street,
    addr.line2 || addr.address_line_2,
  ]
    .filter(Boolean)
    .join(', ');

  const customerCityStatePin = [
    addr.city || addr.address_city,
    addr.state || addr.address_state,
    addr.pincode || addr.pin_code || addr.address_pin_code || addr.zipCode || addr.postal_code
      ? `PIN: ${addr.pincode || addr.pin_code || addr.address_pin_code || addr.zipCode || addr.postal_code}`
      : null,
  ]
    .filter(Boolean)
    .join(', ');

  const customerCountry = addr.country || addr.address_country || '';
  const customerContact =
    order.buyerPhone ||
    order.buyer_phone ||
    order.buyer_phone_number ||
    addr.phone ||
    addr.phone_number ||
    addr.address_phone_number ||
    order.buyerEmail ||
    order.buyer_email ||
    '';

  // Logistics & Delivery Information
  const deliveryRef =
    order.trackingNumber ||
    order.trackingId ||
    (order as any).delivery_id ||
    (order as any).deliveryId ||
    null;

  const courierProvider = order.shippingProvider || (order as any).courier || null;

  // Payment Status
  const paymentStatus = String(
    order.paymentStatus || order.payment_status || order.order_payment_status || 'pending'
  ).toLowerCase();
  const paymentMethod = String(
    order.paymentMethod || order.payment_method || order.order_payment_method || 'Online Payment'
  ).replace(/_/g, ' ');
  const orderStatus = String(
    order.status || order.order_status || order.deliveryStatus || 'confirmed'
  ).replace(/_/g, ' ');

  const isPaid = paymentStatus === 'paid';
  const isCod = paymentMethod.toLowerCase().includes('cod') || paymentMethod.toLowerCase().includes('cash');

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const copyInvoiceNumber = () => {
    if (!invoiceNumber) return;
    navigator.clipboard.writeText(invoiceNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Print stylesheet to enforce A4 document layout when printing or exporting to PDF */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #seller-invoice-print-sheet,
          #seller-invoice-print-sheet * {
            visibility: visible !important;
          }
          #seller-invoice-print-sheet {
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
          .seller-invoice-no-print {
            display: none !important;
          }
        }
      `}</style>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
      >
        <div className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200 flex flex-col">
          {/* Header Action Bar */}
          <div className="seller-invoice-no-print flex items-center justify-between border-b border-slate-200 bg-slate-50/95 px-6 py-3.5 backdrop-blur-md">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600/10 text-blue-600" aria-hidden="true">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 id={titleId} className="text-sm font-bold text-slate-900">Commercial Tax Invoice</h2>
                <p className="text-[11px] font-mono text-slate-500">{invoiceNumber}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-100 transition cursor-pointer"
                title="Print or Save PDF"
              >
                <Printer className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close invoice modal"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition cursor-pointer"
                title="Close"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Printable Invoice Content */}
          <div className="overflow-y-auto p-4 sm:p-8 flex-1 bg-slate-100/60">
            <div
              id="seller-invoice-print-sheet"
              ref={invoiceRef}
              className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm text-slate-900"
            >
              {/* Header Title & References */}
              <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white font-black text-sm">
                      OT
                    </span>
                    <span className="text-xl font-extrabold tracking-tight text-slate-950">OPENED TRADE</span>
                  </div>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Seller Tax Invoice &amp; Packaging Slip
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Official Marketplace Bill of Supply
                  </p>
                </div>

                <div className="text-left sm:text-right space-y-1">
                  <div className="flex items-center sm:justify-end gap-1.5">
                    <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-mono font-bold text-slate-800">
                      {invoiceNumber}
                    </span>
                    <button
                      type="button"
                      onClick={copyInvoiceNumber}
                      aria-label="Copy invoice number"
                      className="seller-invoice-no-print text-slate-400 hover:text-slate-600 transition"
                      title="Copy Invoice ID"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Invoice Date:</span> {formatDate(rawDate)}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Order ID:</span>{' '}
                    <span className="font-mono text-slate-800">{publicOrderNumber}</span>
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold text-slate-600">Order Placed:</span> {formatDateTime(rawDate)}
                  </p>
                </div>
              </div>

              {/* Status Ribbon */}
              <div className="my-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold uppercase tracking-wider text-slate-500 text-[11px]">
                    Payment Status:
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${
                      isPaid
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : isCod
                        ? 'bg-amber-100 text-amber-800 border border-amber-200'
                        : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {isPaid ? <CheckCircle className="h-3 w-3" /> : isCod ? <Banknote className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                    {isPaid ? 'Paid' : isCod ? 'Cash on Delivery' : paymentStatus}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-slate-600">
                  <span className="font-semibold text-slate-500">Method:</span>
                  <span className="capitalize font-semibold text-slate-800">{paymentMethod}</span>
                  <span>•</span>
                  <span className="font-semibold text-slate-500">Fulfillment:</span>
                  <span className="capitalize font-semibold text-slate-800">{orderStatus}</span>
                </div>
              </div>

              {/* Parties Details (Supplier vs Buyer) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-b border-slate-200 pb-6 text-xs">
                {/* Sold By */}
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-blue-600 font-bold uppercase tracking-wider text-[10px]">
                    <Building className="h-3.5 w-3.5" />
                    <span>Sold By / Merchant</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{merchantName}</p>
                  {merchantId && (
                    <p className="text-slate-600">
                      Merchant ID: <span className="font-mono text-slate-800">{merchantId}</span>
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
                  {(merchantEmail || merchantPhone) && (
                    <p className="text-slate-600">
                      Contact: <span className="text-slate-800 font-medium">{[merchantEmail, merchantPhone].filter(Boolean).join(' • ')}</span>
                    </p>
                  )}
                  {merchantTaxId ? (
                    <p className="text-slate-500 pt-0.5">
                      GSTIN / Tax ID:{' '}
                      <span className="font-mono font-medium text-slate-700">{merchantTaxId}</span>
                    </p>
                  ) : (
                    <p className="text-slate-400 pt-0.5 text-[11px]">
                      GST / Tax Status:{' '}
                      <span className="text-slate-600 font-medium">Unregistered / Composition Scheme</span>
                    </p>
                  )}
                </div>

                {/* Billed & Shipped To */}
                <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-1.5 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Billed &amp; Shipped To</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{recipientName}</p>
                  {customerStreet ? (
                    <p className="text-slate-600">{customerStreet}</p>
                  ) : (
                    <p className="text-slate-400 italic text-[11px]">Address on file</p>
                  )}
                  {customerCityStatePin && <p className="text-slate-600">{customerCityStatePin}</p>}
                  {customerCountry && <p className="text-slate-600">{customerCountry}</p>}
                  {customerContact && (
                    <p className="text-slate-500 pt-0.5">
                      Contact: <span className="font-semibold text-slate-700">{customerContact}</span>
                    </p>
                  )}
                  {deliveryRef && (
                    <p className="text-slate-500 pt-0.5">
                      Logistics Ref: <span className="font-mono text-slate-700">{deliveryRef}</span>
                      {courierProvider ? ` (${courierProvider})` : ''}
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
                      <th className="py-2.5 px-3 font-semibold">Product Description</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Unit Price</th>
                      <th className="py-2.5 px-3 font-semibold text-center w-14">Qty</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {normalizedItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50">
                        <td className="py-3 px-3 text-center text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <p className="font-semibold text-slate-900">{item.title}</p>
                          {item.sku ? (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">SKU: {item.sku}</p>
                          ) : item.refId ? (
                            <p className="text-[10px] text-slate-400 font-mono mt-0.5">Item Ref: {item.refId}</p>
                          ) : null}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-slate-700">{formatMoney(item.price)}</td>
                        <td className="py-3 px-3 text-center font-semibold text-slate-900">{item.quantity}</td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {formatMoney(item.lineTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals & Tax Breakdown */}
              <div className="mt-6 flex flex-col sm:flex-row justify-between gap-6 border-b border-slate-200 pb-6 text-xs">
                <div className="max-w-sm space-y-1.5 text-slate-500">
                  <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-700 text-[10px]">
                    <Package className="h-3.5 w-3.5" />
                    <span>Financial Breakdown</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {taxAmount !== null
                      ? `Applicable Taxes: ${formatMoney(taxAmount)}`
                      : 'Applicable taxes are included in individual item prices.'}
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    Settlement for this transaction is managed through Opened Trade Merchant Escrow.
                  </p>
                </div>

                <div className="w-full sm:w-64 space-y-2">
                  <div className="flex justify-between text-slate-600">
                    <span>Items Subtotal:</span>
                    <span className="font-mono font-medium text-slate-900">{formatMoney(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping Charges:</span>
                    <span className="font-mono font-medium text-slate-900">
                      {shippingFee > 0 ? formatMoney(shippingFee) : 'FREE'}
                    </span>
                  </div>
                  {taxAmount !== null && (
                    <div className="flex justify-between text-slate-600">
                      <span>Taxes:</span>
                      <span className="font-mono font-medium text-slate-900">{formatMoney(taxAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Grand Total:</span>
                    <span className="text-base font-extrabold text-blue-600 font-mono">
                      {formatMoney(totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Signatory Footer */}
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left text-xs">
                <div className="space-y-1">
                  <p className="font-semibold text-slate-700">Official Merchant Tax Document</p>
                  <p className="text-[10px] text-slate-400">
                    Computer-generated commercial invoice. Valid for tax, accounting, and logistics audits.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2 text-center">
                  <div className="flex items-center justify-center gap-1.5 text-emerald-600 text-[11px] font-bold">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Authorized Electronic Seal</span>
                  </div>
                  <p className="text-[9px] text-slate-400 mt-0.5">Opened Trade Merchant Verified</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrderInvoiceModal;
