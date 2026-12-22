import { formatMoney, roundMoney } from '../data/currencies';
import type { Customer, PaymentStatus, Product, Sale, SharedCatalogPayload, SharedOrderPayload, ShopSettings } from '../types';

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getNextReceiptNumber(sales: Sale[]): string {
  let maxNum = 1000;
  for (const s of sales) {
    const match = /(\d+)$/.exec(s.receiptNumber);
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `TS-${maxNum + 1}`;
}

export function getSaleStatus(sale: Sale): PaymentStatus {
  const due = roundMoney(sale.total - sale.amountPaid);
  if (due <= 0.009) return 'paid';
  if (sale.amountPaid > 0.009) return 'partial';
  return 'unpaid';
}

export function getSaleBalance(sale: Sale): number {
  return Math.max(0, roundMoney(sale.total - sale.amountPaid));
}

export function getSaleCost(sale: Sale): number {
  return roundMoney(
    sale.items.reduce((sum, item) => sum + Math.max(0, item.unitCost ?? 0) * item.quantity, 0)
  );
}

export function getSaleNetRevenue(sale: Sale): number {
  return Math.max(0, roundMoney(sale.total - (sale.taxAmount || 0)));
}

export function getLocalDateInputValue(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hasMissingItemCost(sale: Sale): boolean {
  return sale.items.some((item) => item.unitCost === undefined || item.unitCost === null);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function buildReceiptText(sale: Sale, shop: ShopSettings): string {
  const status = getSaleStatus(sale);
  const balance = getSaleBalance(sale);
  const lines: string[] = [
    `*${shop.shopName}*`,
    ...(shop.location ? [shop.location] : []),
    `Receipt: ${sale.receiptNumber}`,
    `Date: ${formatDateTime(sale.date)}`,
    `Customer: ${sale.customerName}`,
    '---',
    ...sale.items.map(
      (item) =>
        `${item.quantity}x ${item.name} — ${formatMoney(item.unitPrice * item.quantity, shop.currencyCode)}`
    ),
    '---',
    `Subtotal: ${formatMoney(sale.subtotal, shop.currencyCode)}`,
  ];

  if (sale.discount > 0) {
    lines.push(`Discount: -${formatMoney(sale.discount, shop.currencyCode)}`);
  }
  if (sale.taxAmount > 0) {
    lines.push(`Tax (${sale.taxPercent}%): ${formatMoney(sale.taxAmount, shop.currencyCode)}`);
  }
  lines.push(`*Total: ${formatMoney(sale.total, shop.currencyCode)}*`);
  lines.push(`Paid: ${formatMoney(sale.amountPaid, shop.currencyCode)}`);

  if (balance > 0) {
    lines.push(`*Balance Due: ${formatMoney(balance, shop.currencyCode)}*`);
    if (shop.paymentInstructions) {
      lines.push(`Pay via: ${shop.paymentInstructions}`);
    }
  } else {
    lines.push(`Status: ${status === 'paid' ? 'Paid in full' : status}`);
  }

  if (sale.note) {
    lines.push(`Note: ${sale.note}`);
  }
  if (shop.receiptFooter) {
    lines.push('', shop.receiptFooter);
  }
  if (shop.showAttribution) {
    lines.push('', 'Sent with TallyShop');
  }
  return lines.join('\n');
}

export function buildReminderText(customer: Customer, balance: number, shop: ShopSettings): string {
  const amountText = formatMoney(balance, shop.currencyCode);
  const lines = [
    `Hi ${customer.name},`,
    '',
    `Friendly reminder from *${shop.shopName}* regarding your open balance of *${amountText}*.`,
  ];
  if (shop.paymentInstructions) {
    lines.push(`You can settle via: ${shop.paymentInstructions}`);
  }
  lines.push('', 'Thank you so much for your continued support!');
  if (shop.showAttribution) {
    lines.push('— Sent with TallyShop');
  }
  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string | undefined, text: string): string {
  const cleanDigits = (phone ?? '').replace(/[^\d]/g, '');
  const encoded = encodeURIComponent(text);
  if (cleanDigits.length >= 6) {
    return `https://wa.me/${cleanDigits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function encodeCatalogHash(shop: ShopSettings, products: Product[]): string {
  const payload: SharedCatalogPayload = {
    n: shop.shopName || 'My Shop',
    p: shop.phone || '',
    l: shop.location || '',
    c: shop.currencyCode || 'USD',
    i: shop.paymentInstructions || '',
    items: products
      .filter((item) => item.active)
      .slice(0, 40)
      .map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        category: item.category,
        unit: item.unit,
        desc: item.description,
      })),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#catalog=${base64}`;
}

export function decodeCatalogHash(hash: string): SharedCatalogPayload | null {
  if (!hash || !hash.startsWith('#catalog=')) return null;
  try {
    const raw = hash.slice('#catalog='.length).replace(/-/g, '+').replace(/_/g, '/');
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SharedCatalogPayload;
    if (!parsed || typeof parsed.n !== 'string' || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function encodeOrderHash(payload: SharedOrderPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `#order=${base64}`;
}

export function decodeOrderHash(rawInput: string): SharedOrderPayload | null {
  if (!rawInput) return null;
  try {
    const markerIdx = rawInput.indexOf('#order=');
    const encoded = markerIdx >= 0 ? rawInput.slice(markerIdx + '#order='.length) : rawInput.trim();
    if (!encoded) return null;
    const raw = encoded.replace(/-/g, '+').replace(/_/g, '/').split('&')[0];
    const padded = raw + '='.repeat((4 - (raw.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SharedOrderPayload;
    if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) return null;
    const validItems = parsed.items.filter(
      (i) => i && typeof i.name === 'string' && Number.isFinite(i.price) && i.price >= 0 && Number.isFinite(i.qty) && i.qty > 0
    );
    if (validItems.length === 0) return null;
    return {
      s: typeof parsed.s === 'string' ? parsed.s.slice(0, 80) : undefined,
      n: typeof parsed.n === 'string' && parsed.n.trim() ? parsed.n.trim().slice(0, 80) : 'Walk-in Customer',
      t: typeof parsed.t === 'string' && parsed.t.trim() ? parsed.t.trim().slice(0, 200) : undefined,
      c: typeof parsed.c === 'string' ? parsed.c : 'USD',
      items: validItems.slice(0, 50).map((i) => ({
        id: typeof i.id === 'string' ? i.id : undefined,
        name: i.name.slice(0, 80),
        price: roundMoney(i.price),
        qty: Math.max(1, Math.round(i.qty)),
      })),
    };
  } catch {
    return null;
  }
}

export function exportSalesCSV(sales: Sale[], shop: ShopSettings): void {
  const headers = ['Receipt', 'Date', 'Customer', 'Phone', 'Items', 'Subtotal', 'Discount', 'Tax', 'Total', 'Paid', 'Balance', 'Status', 'Note'];
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = sales.map((s) => [
    s.receiptNumber,
    formatDateTime(s.date),
    s.customerName,
    s.customerPhone ?? '',
    s.items.map((i) => `${i.quantity}x ${i.name}`).join('; '),
    s.subtotal.toFixed(2),
    s.discount.toFixed(2),
    s.taxAmount.toFixed(2),
    s.total.toFixed(2),
    s.amountPaid.toFixed(2),
    getSaleBalance(s).toFixed(2),
    getSaleStatus(s),
    s.note ?? '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(shop.shopName || 'tallyshop').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-sales.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportProfitCSV(
  sales: Sale[],
  expenses: Array<{ title: string; amount: number; category: string; method: string; date: string; note?: string }>,
  shop: ShopSettings
): void {
  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const revenue = roundMoney(sales.reduce((sum, s) => sum + getSaleNetRevenue(s), 0));
  const totalTax = roundMoney(sales.reduce((sum, s) => sum + (s.taxAmount || 0), 0));
  const totalItemCosts = roundMoney(sales.reduce((sum, s) => sum + getSaleCost(s), 0));
  const totalExpenses = roundMoney(expenses.reduce((sum, e) => sum + e.amount, 0));
  const netProfit = roundMoney(revenue - totalItemCosts - totalExpenses);

  const lines: string[] = [
    ['Summary', 'Amount', 'Currency'].join(','),
    ['Net Sales (excl. tax)', revenue.toFixed(2), shop.currencyCode].join(','),
    ...(totalTax > 0 ? [['Tax Collected', totalTax.toFixed(2), shop.currencyCode].join(',')] : []),
    ['Total Item Costs (COGS)', totalItemCosts.toFixed(2), shop.currencyCode].join(','),
    ['Total Operating Expenses', totalExpenses.toFixed(2), shop.currencyCode].join(','),
    ['Net Profit', netProfit.toFixed(2), shop.currencyCode].join(','),
    '',
    ['Date', 'Type', 'Title / Receipt', 'Category / Customer', 'Method', 'Amount', 'Item Cost', 'Note'].join(','),
    ...sales.map((s) =>
      [formatDateTime(s.date), 'Sale', s.receiptNumber, s.customerName, s.payments[0]?.method ?? 'unpaid', s.total.toFixed(2), getSaleCost(s).toFixed(2), s.note ?? '']
        .map(escapeCsv)
        .join(',')
    ),
    ...expenses.map((e) =>
      [formatDateTime(e.date), 'Expense', e.title, e.category, e.method, (-e.amount).toFixed(2), '0.00', e.note ?? '']
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(shop.shopName || 'tallyshop').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-profit-report.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function downloadReceiptImage(sale: Sale, shop: ShopSettings): void {
  const width = 680;
  const lineH = 34;
  const itemRows = Math.max(1, sale.items.length);
  const extraRows =
    (sale.discount > 0 ? 1 : 0) +
    (sale.taxAmount > 0 ? 1 : 0) +
    (getSaleBalance(sale) > 0 ? 1 : 0) +
    (sale.note ? 2 : 0) +
    (shop.paymentInstructions && getSaleBalance(sale) > 0 ? 2 : 0);
  const height = 390 + itemRows * lineH + extraRows * 28 + (shop.showAttribution ? 36 : 0);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#F5F6F7';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.fillRect(32, 32, width - 64, height - 64);
  ctx.strokeRect(32, 32, width - 64, height - 64);

  // Top bar accent
  ctx.fillStyle = '#0F5132';
  ctx.fillRect(32, 32, width - 64, 8);

  let y = 84;
  ctx.fillStyle = '#111827';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(shop.shopName || 'TallyShop', 64, y);
  y += 28;

  if (shop.location || shop.phone) {
    ctx.fillStyle = '#6B7280';
    ctx.font = '15px sans-serif';
    ctx.fillText([shop.location, shop.phone].filter(Boolean).join('  ·  '), 64, y);
    y += 24;
  }

  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(width - 64, y);
  ctx.stroke();
  y += 30;

  ctx.fillStyle = '#374151';
  ctx.font = '15px monospace';
  ctx.fillText(`${sale.receiptNumber}`, 64, y);
  ctx.textAlign = 'right';
  ctx.fillText(formatDateTime(sale.date), width - 64, y);
  ctx.textAlign = 'left';
  y += 26;

  ctx.fillStyle = '#111827';
  ctx.font = '600 16px sans-serif';
  ctx.fillText(`Customer: ${sale.customerName}`, 64, y);
  y += 28;

  ctx.strokeStyle = '#E5E7EB';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(width - 64, y);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 32;

  for (const item of sale.items) {
    ctx.fillStyle = '#111827';
    ctx.font = '16px sans-serif';
    const label = `${item.quantity} × ${item.name}`;
    ctx.fillText(label.slice(0, 38), 64, y);
    ctx.textAlign = 'right';
    ctx.font = '16px monospace';
    ctx.fillText(formatMoney(item.unitPrice * item.quantity, shop.currencyCode), width - 64, y);
    ctx.textAlign = 'left';
    y += lineH;
  }

  y += 4;
  ctx.strokeStyle = '#E5E7EB';
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(width - 64, y);
  ctx.stroke();
  y += 30;

  const drawRow = (label: string, value: string, bold = false, color = '#374151') => {
    ctx.fillStyle = color;
    ctx.font = bold ? 'bold 20px sans-serif' : '15px sans-serif';
    ctx.fillText(label, 64, y);
    ctx.textAlign = 'right';
    ctx.font = bold ? 'bold 20px monospace' : '15px monospace';
    ctx.fillText(value, width - 64, y);
    ctx.textAlign = 'left';
    y += bold ? 34 : 26;
  };

  drawRow('Subtotal', formatMoney(sale.subtotal, shop.currencyCode));
  if (sale.discount > 0) drawRow('Discount', `-${formatMoney(sale.discount, shop.currencyCode)}`);
  if (sale.taxAmount > 0) drawRow(`Tax (${sale.taxPercent}%)`, formatMoney(sale.taxAmount, shop.currencyCode));
  drawRow('Total', formatMoney(sale.total, shop.currencyCode), true, '#111827');
  drawRow('Paid', formatMoney(sale.amountPaid, shop.currencyCode), false, '#15803D');

  const balance = getSaleBalance(sale);
  if (balance > 0) {
    drawRow('Balance Due', formatMoney(balance, shop.currencyCode), true, '#B91C1C');
  } else {
    drawRow('Status', 'Paid in full', false, '#15803D');
  }

  if (balance > 0 && shop.paymentInstructions) {
    y += 8;
    ctx.fillStyle = '#4B5563';
    ctx.font = '14px sans-serif';
    ctx.fillText(`Payment: ${shop.paymentInstructions}`.slice(0, 64), 64, y);
    y += 24;
  }

  if (sale.note) {
    y += 8;
    ctx.fillStyle = '#4B5563';
    ctx.font = 'italic 14px sans-serif';
    ctx.fillText(`Note: ${sale.note}`.slice(0, 64), 64, y);
    y += 24;
  }

  y += 18;
  ctx.fillStyle = '#6B7280';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  if (shop.receiptFooter) {
    ctx.fillText(shop.receiptFooter.slice(0, 62), width / 2, y);
    y += 26;
  }
  if (shop.showAttribution) {
    ctx.fillStyle = '#0F5132';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('Made with TallyShop', width / 2, y);
  }

  const link = document.createElement('a');
  link.download = `${sale.receiptNumber.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

export function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
