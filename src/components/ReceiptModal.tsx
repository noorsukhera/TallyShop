import React, { useState } from 'react';
import { Check, Copy, Download, MessageCircle, Printer, Trash2, X } from 'lucide-react';
import { formatMoney, getCurrency } from '../data/currencies';
import type { PaymentMethod, Sale, ShopSettings } from '../types';
import {
  buildReceiptText,
  buildWhatsAppUrl,
  copyToClipboard,
  downloadReceiptImage,
  formatDateTime,
  formatShortDate,
  getSaleBalance,
  getSaleStatus,
} from '../utils/share';

interface ReceiptModalProps {
  sale: Sale;
  settings: ShopSettings;
  onClose: () => void;
  onRecordPayment: (saleId: string, amount: number, method: PaymentMethod, note?: string) => void;
  onDelete: (saleId: string) => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  sale,
  settings,
  onClose,
  onRecordPayment,
  onDelete,
}) => {
  const [copied, setCopied] = useState(false);
  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState(() => String(getSaleBalance(sale) || ''));
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const cur = settings.currencyCode;
  const symbol = getCurrency(cur).symbol;
  const balance = getSaleBalance(sale);
  const status = getSaleStatus(sale);
  const receiptText = buildReceiptText(sale, settings);

  const handleCopy = async () => {
    const ok = await copyToClipboard(receiptText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleWhatsApp = () => {
    const url = buildWhatsAppUrl(sale.customerPhone, receiptText);
    window.location.href = url;
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(payAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    onRecordPayment(sale.id, num, payMethod, payNote);
    setShowPayForm(false);
    setPayNote('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-4 shrink-0">
          <div className="text-sm font-semibold text-gray-900">
            Receipt <span className="font-mono text-gray-500">{sale.receiptNumber}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Paper receipt preview */}
          <div className="printable-receipt rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="h-1.5 bg-[#0F5132]" />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{settings.shopName || 'My Shop'}</h3>
                  {(settings.location || settings.phone) && (
                    <p className="mt-0.5 text-xs text-gray-500">
                      {[settings.location, settings.phone].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono text-gray-500">{sale.receiptNumber}</div>
                  <div
                    className={`mt-0.5 text-xs font-semibold ${
                      status === 'paid'
                        ? 'text-emerald-700'
                        : status === 'partial'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  >
                    {status === 'paid' ? 'Paid in full' : status === 'partial' ? 'Partial payment' : 'Unpaid credit'}
                  </div>
                </div>
              </div>

              <div className="border-t border-dashed border-gray-200 pt-3 flex items-center justify-between gap-4 text-xs text-gray-600">
                <div>
                  <span className="text-gray-400">Customer </span>
                  <span className="font-medium text-gray-900">{sale.customerName}</span>
                </div>
                <span className="font-mono text-gray-500 shrink-0">{formatDateTime(sale.date)}</span>
              </div>

              <div className="border-t border-dashed border-gray-200 pt-3 space-y-2">
                {sale.items.map((item, idx) => (
                  <div key={idx} className="flex items-baseline justify-between gap-3 text-sm">
                    <div className="text-gray-900 min-w-0">
                      <span className="font-mono text-gray-500 mr-1.5">{item.quantity}×</span>
                      {item.name}
                    </div>
                    <span className="font-mono text-gray-900 tabular-nums shrink-0">
                      {formatMoney(item.unitPrice * item.quantity, cur)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-gray-200 pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatMoney(sale.subtotal, cur)}</span>
                </div>
                {sale.discount > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Discount</span>
                    <span className="font-mono tabular-nums">-{formatMoney(sale.discount, cur)}</span>
                  </div>
                )}
                {sale.taxAmount > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Tax ({sale.taxPercent}%)</span>
                    <span className="font-mono tabular-nums">{formatMoney(sale.taxAmount, cur)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-gray-900 pt-1">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">{formatMoney(sale.total, cur)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 text-sm">
                  <span>Amount paid</span>
                  <span className="font-mono tabular-nums">{formatMoney(sale.amountPaid, cur)}</span>
                </div>
                {balance > 0 && (
                  <div className="flex justify-between text-red-700 font-semibold text-sm pt-0.5">
                    <span>Balance due</span>
                    <span className="font-mono tabular-nums">{formatMoney(balance, cur)}</span>
                  </div>
                )}
              </div>

              {balance > 0 && settings.paymentInstructions && (
                <div className="text-xs text-gray-600 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="font-medium text-gray-800">Pay via: </span>
                  {settings.paymentInstructions}
                </div>
              )}

              {sale.note && (
                <p className="text-xs text-gray-500 italic">Note: {sale.note}</p>
              )}

              <div className="border-t border-dashed border-gray-200 pt-3 text-center space-y-1">
                {settings.receiptFooter && (
                  <p className="text-xs text-gray-500">{settings.receiptFooter}</p>
                )}
                {settings.showAttribution && (
                  <p className="text-[11px] font-medium text-[#0F5132]">Made with TallyShop</p>
                )}
              </div>
            </div>
          </div>

          {/* Payment history */}
          {sale.payments.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-gray-700">Payment history</div>
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {sale.payments.map((p) => (
                  <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs bg-white">
                    <div className="text-gray-600">
                      <span className="capitalize font-medium text-gray-900">{p.method}</span>
                      {' · '}
                      {formatShortDate(p.date)}
                      {p.note ? ` · ${p.note}` : ''}
                    </div>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {formatMoney(p.amount, cur)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Settle remaining balance */}
          {balance > 0 && (
            <div>
              {!showPayForm ? (
                <button
                  type="button"
                  onClick={() => {
                    setPayAmount(String(balance));
                    setShowPayForm(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800 transition-colors"
                >
                  Record payment ({formatMoney(balance, cur)} due)
                </button>
              ) : (
                <form onSubmit={handlePaySubmit} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <div className="text-xs font-semibold text-gray-800">Add payment toward receipt</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Amount ({symbol})</label>
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        max={balance}
                        value={payAmount}
                        onChange={(e) => setPayAmount(e.target.value)}
                        className="w-full min-h-[40px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Method</label>
                      <select
                        value={payMethod}
                        onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                        className="w-full min-h-[40px] px-3 text-sm border border-gray-200 rounded-lg bg-white"
                      >
                        <option value="cash">Cash</option>
                        <option value="mobile">Mobile money / UPI</option>
                        <option value="transfer">Bank transfer</option>
                        <option value="card">Card</option>
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Optional note"
                    className="w-full min-h-[40px] px-3 text-sm border border-gray-200 rounded-lg bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="flex-1 min-h-[40px] rounded-lg bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25]"
                    >
                      Save payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPayForm(false)}
                      className="px-4 min-h-[40px] rounded-lg border border-gray-200 bg-white text-sm text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Share action buttons */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleWhatsApp}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Send on WhatsApp
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-700 shrink-0" /> : <Copy className="w-4 h-4 shrink-0" />}
              {copied ? 'Copied' : 'Copy text'}
            </button>
            <button
              type="button"
              onClick={() => downloadReceiptImage(sale, settings)}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              Save image
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              Print / PDF
            </button>
          </div>

          {/* Delete receipt inline confirm */}
          <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-3">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-red-700 min-h-[36px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete receipt
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full">
                <span className="text-xs text-red-700 flex-1">Delete receipt and restore stock?</span>
                <button
                  type="button"
                  onClick={() => onDelete(sale.id)}
                  className="px-3 min-h-[34px] rounded-md bg-red-700 text-white text-xs font-medium"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 min-h-[34px] rounded-md border border-gray-200 text-xs text-gray-700"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
