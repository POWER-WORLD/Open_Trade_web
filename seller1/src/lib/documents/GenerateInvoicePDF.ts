export type InvoiceItem = {
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  tax: number;
  total: number;
};

export type InvoiceDocumentPayload = {
  orderId: string;
  invoiceId: string;
  issuedAt: string;
  currency: string;
  sellerName: string;
  sellerAddress: string;
  buyerName: string;
  buyerAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  tax: number;
  shippingFee: number;
  platformFee: number;
  codCharges: number;
  total: number;
  settlementAmount: number;
  items: InvoiceItem[];
};

export type PrintableDocument = {
  title: string;
  fileName: string;
  html: string;
};

function formatCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

export function generateInvoiceDocument(payload: InvoiceDocumentPayload): PrintableDocument {
  const rows = payload.items
    .map(
      (item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.sku}</td>
        <td>${item.quantity}</td>
        <td>${formatCurrency(item.unitPrice, payload.currency)}</td>
        <td>${formatCurrency(item.discount, payload.currency)}</td>
        <td>${formatCurrency(item.tax, payload.currency)}</td>
        <td>${formatCurrency(item.total, payload.currency)}</td>
      </tr>
    `
    )
    .join('');

  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Invoice ${payload.invoiceId}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; }
          h1 { font-size: 20px; margin: 0 0 8px; }
          h2 { font-size: 14px; margin: 0 0 8px; color: #475569; }
          .header { display: flex; justify-content: space-between; margin-bottom: 24px; }
          .panel { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border-bottom: 1px solid #e2e8f0; text-align: left; padding: 8px; font-size: 12px; }
          th { background: #f8fafc; text-transform: uppercase; font-size: 10px; letter-spacing: 0.1em; }
          .summary { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; font-size: 12px; }
          .summary div { display: flex; justify-content: space-between; }
          .total { font-weight: bold; font-size: 14px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h1>Tax Invoice</h1>
            <h2>Invoice ID: ${payload.invoiceId}</h2>
            <div>Order ID: ${payload.orderId}</div>
            <div>Issued: ${payload.issuedAt}</div>
          </div>
          <div>
            <h2>Seller</h2>
            <div>${payload.sellerName}</div>
            <div>${payload.sellerAddress}</div>
          </div>
        </div>

        <div class="panel">
          <h2>Bill To</h2>
          <div>${payload.buyerName}</div>
          <div>${payload.buyerAddress}</div>
        </div>

        <div class="panel">
          <h2>Order Items</h2>
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Unit Price</th>
                <th>Discount</th>
                <th>Tax</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>

        <div class="panel">
          <h2>Payment Summary</h2>
          <div class="summary">
            <div><span>Subtotal</span><span>${formatCurrency(payload.subtotal, payload.currency)}</span></div>
            <div><span>Tax</span><span>${formatCurrency(payload.tax, payload.currency)}</span></div>
            <div><span>Shipping fee</span><span>${formatCurrency(payload.shippingFee, payload.currency)}</span></div>
            <div><span>Platform fee</span><span>${formatCurrency(payload.platformFee, payload.currency)}</span></div>
            <div><span>COD charges</span><span>${formatCurrency(payload.codCharges, payload.currency)}</span></div>
            <div class="total"><span>Total</span><span>${formatCurrency(payload.total, payload.currency)}</span></div>
            <div><span>Settlement amount</span><span>${formatCurrency(payload.settlementAmount, payload.currency)}</span></div>
            <div><span>Payment method</span><span>${payload.paymentMethod}</span></div>
            <div><span>Payment status</span><span>${payload.paymentStatus}</span></div>
          </div>
        </div>
      </body>
    </html>
  `;

  return {
    title: `Invoice ${payload.invoiceId}`,
    fileName: `invoice-${payload.invoiceId}.pdf`,
    html,
  };
}

export function openPrintableDocument(doc: PrintableDocument): void {
  const popup = window.open('', '_blank', 'width=960,height=720');
  if (!popup) return;
  popup.document.write(doc.html);
  popup.document.close();
  popup.focus();
  popup.print();
}
