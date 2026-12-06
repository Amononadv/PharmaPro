export type ReceiptSettings = {
  pharmaName?: string;
  phone?: string;
  address?: string;
  receiptWidth?: number;
  receiptHeight?: number;
  printPharmacyInfo?: boolean;
};

export type PrintableInvoiceItem = {
  name: string;
  quantity: number;
  unitType?: string;
  unitPrice: number;
  subtotal: number;
};

export type PrintableInvoice = {
  id: number | string;
  createdAt?: string;
  saleType: string;
  bankType?: string | null;
  processId?: string | null;
  discount?: number;
  totalAmount: number;
  cashier?: string;
  items: PrintableInvoiceItem[];
};

const LABELS = {
  ar: {
    invoice: "فاتورة مبيعات",
    invoiceNo: "رقم الفاتورة",
    date: "التاريخ",
    cashier: "البائع",
    payment: "طريقة الدفع",
    cash: "نقدي (كاش)",
    bank: "تحويل بنكي",
    processId: "رقم العملية",
    item: "الصنف",
    qty: "الكمية",
    price: "السعر",
    total: "الإجمالي",
    discount: "الخصم",
    netTotal: "الصافي المطلوب",
    thanks: "شكراً لتعاملكم معنا",
  },
  en: {
    invoice: "Sales Invoice",
    invoiceNo: "Invoice #",
    date: "Date",
    cashier: "Cashier",
    payment: "Payment",
    cash: "Cash",
    bank: "Bank Transfer",
    processId: "Process ID",
    item: "Item",
    qty: "Qty",
    price: "Price",
    total: "Total",
    discount: "Discount",
    netTotal: "Net Total",
    thanks: "Thank you for your visit",
  },
};

export function buildInvoiceHtml(
  invoice: PrintableInvoice,
  settings: ReceiptSettings = {},
  lang: "ar" | "en" = "ar",
  compact = false
): string {
  const L = LABELS[lang] || LABELS.ar;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const widthMm = Number(settings.receiptWidth) || 80;
  const heightMm = Number(settings.receiptHeight) || 200;
  const showInfo =
    settings.printPharmacyInfo !== undefined ? settings.printPharmacyInfo : true;
  const dateStr = invoice.createdAt
    ? new Date(invoice.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")
    : new Date().toLocaleString(lang === "ar" ? "ar-EG" : "en-US");

  const rowsHtml = invoice.items
    .map(
      (it) => `
      <tr>
        <td>${it.name}</td>
        <td style="text-align:center">${it.quantity}</td>
        <td style="text-align:end">${Number(it.unitPrice).toFixed(2)}</td>
        <td style="text-align:end">${Number(it.subtotal).toFixed(2)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>${L.invoice} #${invoice.id}</title>
<style>
  @page { size: ${compact ? `${widthMm}mm auto` : `${widthMm}mm ${heightMm}mm`}; margin: 4mm; }
  body {
    font-family: Tahoma, Arial, sans-serif;
    direction: ${dir};
    width: ${compact ? `${Math.max(widthMm - 8, 58)}mm` : "100%"};
    max-width: ${compact ? `${widthMm}mm` : "720px"};
    margin: 0 auto;
    padding: 8px;
    color: #111;
    font-size: ${compact ? "11px" : "13px"};
  }
  .center { text-align: center; }
  .brand { font-size: ${compact ? "15px" : "20px"}; font-weight: bold; margin-bottom: 2px; }
  .muted { color: #555; font-size: ${compact ? "10px" : "12px"}; }
  hr { border: none; border-top: 1px dashed #999; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { padding: 4px 2px; border-bottom: 1px solid #eee; font-size: ${compact ? "11px" : "12px"}; }
  th { text-align: start; font-weight: bold; border-bottom: 1px solid #333; }
  .summary { margin-top: 8px; }
  .row { display: flex; justify-content: space-between; margin: 3px 0; }
  .grand { font-size: ${compact ? "13px" : "16px"}; font-weight: bold; border-top: 1px solid #333; padding-top: 4px; }
</style>
</head>
<body>
  ${
    showInfo
      ? `<div class="center">
          <div class="brand">${settings.pharmaName || "PharmaPro"}</div>
          ${settings.address ? `<div class="muted">${settings.address}</div>` : ""}
          ${settings.phone ? `<div class="muted">${settings.phone}</div>` : ""}
        </div><hr />`
      : ""
  }
  <div class="center"><b>${L.invoice}</b></div>
  <div class="row"><span>${L.invoiceNo}:</span><span>#${invoice.id}</span></div>
  <div class="row"><span>${L.date}:</span><span>${dateStr}</span></div>
  ${invoice.cashier ? `<div class="row"><span>${L.cashier}:</span><span>${invoice.cashier}</span></div>` : ""}
  <div class="row"><span>${L.payment}:</span><span>${
    invoice.saleType === "bank"
      ? `${L.bank}${invoice.bankType ? ` (${invoice.bankType})` : ""}`
      : L.cash
  }</span></div>
  ${invoice.processId ? `<div class="row"><span>${L.processId}:</span><span>${invoice.processId}</span></div>` : ""}
  <hr />
  <table>
    <thead>
      <tr>
        <th>${L.item}</th>
        <th style="text-align:center">${L.qty}</th>
        <th style="text-align:end">${L.price}</th>
        <th style="text-align:end">${L.total}</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="summary">
    ${
      Number(invoice.discount || 0) > 0
        ? `<div class="row"><span>${L.discount}:</span><span>SDG ${Number(invoice.discount).toFixed(2)}</span></div>`
        : ""
    }
    <div class="row grand"><span>${L.netTotal}:</span><span>SDG ${Number(invoice.totalAmount).toFixed(2)}</span></div>
  </div>
  <hr />
  <div class="center muted">${L.thanks}</div>
</body>
</html>`;
}

export function openInvoiceInNewWindow(
  invoice: PrintableInvoice,
  settings: ReceiptSettings = {},
  lang: "ar" | "en" = "ar"
) {
  const html = buildInvoiceHtml(invoice, settings, lang, false);
  const win = window.open("", "_blank", "width=820,height=700");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

export function printThermalReceipt(
  invoice: PrintableInvoice,
  settings: ReceiptSettings = {},
  lang: "ar" | "en" = "ar"
) {
  const html = buildInvoiceHtml(invoice, settings, lang, true);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (document.body.contains(iframe)) {
        document.body.removeChild(iframe);
      }
    }, 1000);
  }, 250);
}

export function printReportInNewWindow(
  title: string,
  summaryCards: { label: string; value: string }[],
  headers: string[],
  rows: string[][],
  settings: ReceiptSettings = {},
  lang: "ar" | "en" = "ar"
) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  const showInfo =
    settings.printPharmacyInfo !== undefined ? settings.printPharmacyInfo : true;
  const dateStr = new Date().toLocaleString(lang === "ar" ? "ar-EG" : "en-US");

  const summaryHtml = summaryCards
    .map(
      (c) =>
        `<div style="border:1px solid #ddd;border-radius:8px;padding:8px 12px;min-width:130px;flex:1">
          <div style="font-size:11px;color:#666">${c.label}</div>
          <div style="font-size:15px;font-weight:bold;margin-top:4px">${c.value}</div>
        </div>`
    )
    .join("");

  const thHtml = headers.map((h) => `<th>${h}</th>`).join("");
  const bodyHtml = rows
    .map(
      (r) =>
        `<tr>${r.map((cell) => `<td>${cell}</td>`).join("")}</tr>`
    )
    .join("");

  const html = `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: Tahoma, Arial, sans-serif; direction: ${dir}; padding: 20px; color: #111; }
  .head { text-align: center; margin-bottom: 16px; }
  .cards { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: start; }
  th { background: #f4f4f5; font-weight: bold; }
</style>
</head>
<body>
  <div class="head">
    ${showInfo ? `<div style="font-size:18px;font-weight:bold">${settings.pharmaName || "PharmaPro"}</div>` : ""}
    ${showInfo && settings.address ? `<div style="font-size:12px;color:#555">${settings.address} ${settings.phone ? "· " + settings.phone : ""}</div>` : ""}
    <h2 style="margin:8px 0 4px">${title}</h2>
    <div style="font-size:11px;color:#666">${dateStr}</div>
  </div>
  ${summaryCards.length ? `<div class="cards">${summaryHtml}</div>` : ""}
  <table>
    <thead><tr>${thHtml}</tr></thead>
    <tbody>${bodyHtml}</tbody>
  </table>
</body>
</html>`;

  const win = window.open("", "_blank", "width=950,height=750");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}
