export type ShippingLabelPayload = {
  orderId: string;
  trackingId: string;
  routingCode: string;
  courierName: string;
  packageWeight: string;
  packageDimensions: string;
  codAmount: number;
  currency: string;
  barcode: string;
  qrCode: string;
  shipFrom: string;
  shipTo: string;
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

export function generateShippingLabelDocument(payload: ShippingLabelPayload): PrintableDocument {
  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Shipping Label ${payload.trackingId}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 24px; }
          .label { border: 2px solid #0f172a; border-radius: 16px; padding: 20px; max-width: 720px; }
          .row { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
          .panel { border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; }
          h1 { font-size: 18px; margin: 0 0 8px; }
          h2 { font-size: 12px; margin: 0 0 4px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; }
          .code { font-size: 14px; font-weight: bold; letter-spacing: 0.2em; }
          .barcode, .qr { border: 1px dashed #94a3b8; padding: 12px; text-align: center; font-size: 12px; color: #64748b; }
        </style>
      </head>
      <body>
        <div class="label">
          <div class="row">
            <div>
              <h1>Shipping Label</h1>
              <div>Order: ${payload.orderId}</div>
              <div>Tracking: ${payload.trackingId}</div>
              <div>Courier: ${payload.courierName}</div>
            </div>
            <div class="panel">
              <h2>Routing</h2>
              <div class="code">${payload.routingCode}</div>
              <div>Weight: ${payload.packageWeight}</div>
              <div>Dimensions: ${payload.packageDimensions}</div>
            </div>
          </div>

          <div class="row">
            <div class="panel" style="flex: 1;">
              <h2>Ship From</h2>
              <div>${payload.shipFrom}</div>
            </div>
            <div class="panel" style="flex: 1;">
              <h2>Ship To</h2>
              <div>${payload.shipTo}</div>
            </div>
          </div>

          <div class="row">
            <div class="panel" style="flex: 1;">
              <h2>COD Amount</h2>
              <div>${formatCurrency(payload.codAmount, payload.currency)}</div>
            </div>
            <div class="panel" style="flex: 1;">
              <h2>Tracking</h2>
              <div>${payload.trackingId}</div>
            </div>
          </div>

          <div class="row">
            <div class="barcode" style="flex: 1;">
              Barcode: ${payload.barcode || 'BARCODE'}
            </div>
            <div class="qr" style="flex: 1;">
              QR: ${payload.qrCode || 'QR CODE'}
            </div>
          </div>
        </div>
      </body>
    </html>
  `;

  return {
    title: `Shipping Label ${payload.trackingId}`,
    fileName: `shipping-label-${payload.trackingId}.pdf`,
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
