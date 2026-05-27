export type PackagingSlipItem = {
  name: string;
  sku: string;
  quantity: number;
  location: string;
};

export type PackagingSlipPayload = {
  orderId: string;
  warehouse: string;
  createdAt: string;
  items: PackagingSlipItem[];
  notes: string;
};

export type PrintableDocument = {
  title: string;
  fileName: string;
  html: string;
};

export function generatePackagingSlipDocument(payload: PackagingSlipPayload): PrintableDocument {
  const rows = payload.items
    .map(
      (item) => `
      <tr>
        <td>${item.name}</td>
        <td>${item.sku}</td>
        <td>${item.quantity}</td>
        <td>${item.location}</td>
      </tr>
    `
    )
    .join('');

  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Packing Slip ${payload.orderId}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 32px; }
          h1 { font-size: 18px; margin: 0 0 8px; }
          .panel { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border-bottom: 1px solid #e2e8f0; text-align: left; padding: 8px; font-size: 12px; }
          th { background: #f8fafc; text-transform: uppercase; font-size: 10px; letter-spacing: 0.1em; }
        </style>
      </head>
      <body>
        <div class="panel">
          <h1>Packing Slip</h1>
          <div>Order ID: ${payload.orderId}</div>
          <div>Warehouse: ${payload.warehouse}</div>
          <div>Created: ${payload.createdAt}</div>
        </div>

        <div class="panel">
          <h1>Pick List</h1>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Qty</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
        </div>

        <div class="panel">
          <h1>Notes</h1>
          <div>${payload.notes || 'No special handling instructions.'}</div>
        </div>
      </body>
    </html>
  `;

  return {
    title: `Packaging Slip ${payload.orderId}`,
    fileName: `packaging-slip-${payload.orderId}.pdf`,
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
