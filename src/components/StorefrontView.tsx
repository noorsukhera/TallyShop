import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Check, Copy, MessageCircle, Minus, Plus, QrCode, Share2, ShoppingBag, X } from 'lucide-react';
import { formatMoney } from '../data/currencies';
import type { SharedCatalogPayload, SharedOrderPayload } from '../types';
import { buildWhatsAppUrl, copyToClipboard, encodeOrderHash } from '../utils/share';
import { BrandMark } from './BrandLogo';
import { ProductImage } from './ProductImage';

interface StorefrontItem {
  id: string;
  name: string;
  price: number;
  category: string;
  unit?: string;
  description?: string;
  imageUrl?: string;
}

interface StorefrontViewProps {
  shopName: string;
  location?: string;
  phone?: string;
  currencyCode: string;
  paymentInstructions?: string;
  items: StorefrontItem[];
  onBack?: () => void;
  backLabel?: string;
}

export function payloadToStorefrontProps(payload: SharedCatalogPayload) {
  return {
    shopName: payload.n,
    phone: payload.p,
    location: payload.l,
    currencyCode: payload.c,
    paymentInstructions: payload.i,
    items: payload.items.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      category: item.category,
      unit: item.unit,
      description: item.desc,
    })),
  };
}

export const StorefrontView: React.FC<StorefrontViewProps> = ({
  shopName,
  location,
  phone,
  currencyCode,
  paymentInstructions,
  items,
  onBack,
  backLabel = 'Back to shop admin',
}) => {
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [buyerName, setBuyerName] = useState('');
  const [buyerNote, setBuyerNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [showOrderQr, setShowOrderQr] = useState(false);
  const [orderQrDataUrl, setOrderQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) set.add(item.category || 'General');
    return ['All', ...Array.from(set)];
  }, [items]);

  const visibleItems = useMemo(
    () => (category === 'All' ? items : items.filter((i) => (i.category || 'General') === category)),
    [items, category]
  );

  const cartRows = useMemo(() => {
    return items
      .filter((i) => (cart[i.id] ?? 0) > 0)
      .map((item) => ({ item, qty: cart[item.id] }));
  }, [items, cart]);

  const totalCount = useMemo(() => cartRows.reduce((s, r) => s + r.qty, 0), [cartRows]);
  const totalAmount = useMemo(
    () => cartRows.reduce((s, r) => s + r.item.price * r.qty, 0),
    [cartRows]
  );

  const orderPayload: SharedOrderPayload = useMemo(
    () => ({
      s: shopName,
      n: buyerName.trim() || 'Walk-in Customer',
      t: buyerNote.trim() || undefined,
      c: currencyCode,
      items: cartRows.map((r) => ({
        id: r.item.id,
        name: r.item.name,
        price: r.item.price,
        qty: r.qty,
      })),
    }),
    [shopName, buyerName, buyerNote, currencyCode, cartRows]
  );

  const orderUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/${encodeOrderHash(orderPayload)}`;
  }, [orderPayload]);

  useEffect(() => {
    if (!showOrderQr || cartRows.length === 0) return;
    let active = true;
    QRCode.toDataURL(orderUrl, {
      width: 260,
      margin: 2,
      color: { dark: '#0F5132', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setOrderQrDataUrl(url);
      })
      .catch(() => {
        if (active) setOrderQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [showOrderQr, orderUrl, cartRows.length]);

  const adjust = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const buildOrderMessage = () => {
    const lines = [
      `Hi ${shopName}, I would like to place an order:`,
      '',
      ...cartRows.map(
        (r) => `• ${r.qty}× ${r.item.name} (${formatMoney(r.item.price * r.qty, currencyCode)})`
      ),
      '',
      `*Estimated total: ${formatMoney(totalAmount, currencyCode)}*`,
    ];
    if (buyerName.trim()) lines.push(`Name: ${buyerName.trim()}`);
    if (buyerNote.trim()) lines.push(`Note / address: ${buyerNote.trim()}`);
    lines.push('', `Open in TallyShop: ${orderUrl}`);
    return lines.join('\n');
  };

  const handleCopyOrder = async () => {
    const ok = await copyToClipboard(buildOrderMessage());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleCopyOrderLink = async () => {
    const ok = await copyToClipboard(orderUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const handleShareOrder = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Order for ${shopName}`,
          text: `${orderPayload.n} — ${totalCount} ${totalCount === 1 ? 'item' : 'items'} (${formatMoney(totalAmount, currencyCode)})`,
          url: orderUrl,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopyOrderLink();
  };

  const handleWhatsAppOrder = () => {
    window.location.href = buildWhatsAppUrl(phone, buildOrderMessage());
  };

  return (
    <div className="space-y-6 pb-28">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F5132] hover:underline min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" />
          {backLabel}
        </button>
      )}

      <header className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">{shopName}</h1>
        <p className="mt-1 text-sm text-gray-600">
          {[location, phone].filter(Boolean).join(' · ') || 'Tap items below to build your order.'}
        </p>
        {paymentInstructions && (
          <p className="mt-2 text-xs text-gray-500">Payment: {paymentInstructions}</p>
        )}
      </header>

      {categories.length > 2 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors min-h-[38px] ${
                category === cat
                  ? 'bg-[#0F5132] text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center text-sm text-gray-500">
          No items are listed in this catalog yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((item) => {
            const qty = cart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-gray-100 overflow-hidden">
                  <ProductImage src={item.imageUrl} alt={item.name} />
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <div className="text-xs text-gray-500">
                    {item.category}
                    {item.unit ? ` · ${item.unit}` : ''}
                  </div>
                  <h2 className="mt-0.5 text-base font-semibold text-gray-900">{item.name}</h2>
                  {item.description && (
                    <p className="mt-1 text-xs text-gray-600 line-clamp-2">{item.description}</p>
                  )}
                  <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                    <span className="text-base font-mono font-bold text-gray-900 tabular-nums">
                      {formatMoney(item.price, currencyCode)}
                    </span>
                    {qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => adjust(item.id, 1)}
                        className="min-h-[40px] px-4 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] whitespace-nowrap"
                      >
                        Add
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adjust(item.id, -1)}
                          aria-label={`Remove one ${item.name}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-gray-200 text-gray-800 hover:bg-gray-50"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-6 text-center text-sm font-mono font-semibold tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjust(item.id, 1)}
                          aria-label={`Add one ${item.name}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D25]"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalCount > 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <ShoppingBag className="w-4 h-4 text-[#0F5132]" />
              Your order ({totalCount} {totalCount === 1 ? 'item' : 'items'})
            </div>
            <div className="text-lg font-mono font-bold text-gray-900 tabular-nums">
              {formatMoney(totalAmount, currencyCode)}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Your name"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
            <input
              type="text"
              value={buyerNote}
              onChange={(e) => setBuyerNote(e.target.value)}
              placeholder="Table #, pickup time, or note"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowOrderQr(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
            >
              <QrCode className="w-4 h-4 shrink-0" />
              Show Order QR (Offline)
            </button>
            <button
              type="button"
              onClick={handleShareOrder}
              className="inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl border border-[#0F5132]/30 bg-[#0F5132]/[0.05] text-[#0F5132] text-sm font-semibold hover:bg-[#0F5132]/10"
            >
              {copiedLink ? <Check className="w-4 h-4 shrink-0" /> : <Share2 className="w-4 h-4 shrink-0" />}
              {copiedLink ? 'Order link copied' : 'Send link to TallyShop'}
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleWhatsAppOrder}
              className="flex-1 inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-gray-800 text-xs font-medium hover:bg-gray-50"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Send on WhatsApp
            </button>
            <button
              type="button"
              onClick={handleCopyOrder}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-medium hover:bg-gray-50"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-700 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              {copied ? 'Copied text' : 'Copy text'}
            </button>
          </div>
        </div>
      )}

      {showOrderQr && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
          <div className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900">Show QR to shopkeeper</h2>
              <button
                type="button"
                onClick={() => setShowOrderQr(false)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-center">
              <p className="text-xs text-gray-600">
                No WhatsApp or internet needed. Let <strong>{shopName}</strong> scan this QR code inside TallyShop to load your order directly.
              </p>
              {orderQrDataUrl ? (
                <div className="inline-flex flex-col items-center p-3 bg-white border border-gray-200 rounded-2xl">
                  <img
                    src={orderQrDataUrl}
                    alt="Customer order QR code"
                    className="w-56 h-56 rounded-lg"
                  />
                </div>
              ) : (
                <div className="h-56 flex items-center justify-center text-xs text-gray-400">
                  Generating QR code...
                </div>
              )}
              <div className="text-sm font-semibold text-gray-900 font-mono tabular-nums">
                {totalCount} {totalCount === 1 ? 'item' : 'items'} · {formatMoney(totalAmount, currencyCode)}
              </div>
              <button
                type="button"
                onClick={handleCopyOrderLink}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-gray-200 text-xs font-medium text-gray-800 hover:bg-gray-50"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                {copiedLink ? 'Order link copied' : 'Copy order link'}
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-gray-400">
        <BrandMark size={16} />
        Powered by TallyShop — Offline pocket catalog
      </p>
    </div>
  );
};
