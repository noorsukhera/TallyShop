import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, MessageCircle, Plus, Search, Trash2, UserPlus, X } from 'lucide-react';
import { formatMoney, getCurrency, roundMoney } from '../data/currencies';
import { t } from '../i18n/translations';
import type { Customer, PaymentMethod, Sale, ShopSettings } from '../types';
import {
  buildReminderText,
  buildWhatsAppUrl,
  copyToClipboard,
  formatShortDate,
  getSaleBalance,
  getSaleStatus,
} from '../utils/share';

interface CreditLedgerViewProps {
  settings: ShopSettings;
  customers: Customer[];
  sales: Sale[];
  customerSummaries: Map<string, { balance: number; totalSpent: number; orders: number; lastDate: string | null }>;
  initialCustomerId?: string;
  onSaveCustomer: (customer: Omit<Customer, 'id' | 'createdAt'> & { id?: string }) => Customer;
  onDeleteCustomer: (id: string) => void;
  onRecordPaymentForCustomer: (customerId: string, amount: number, method: PaymentMethod, note?: string) => void;
  onSelectSale: (sale: Sale) => void;
}

export const CreditLedgerView: React.FC<CreditLedgerViewProps> = ({
  settings,
  customers,
  sales,
  customerSummaries,
  initialCustomerId,
  onSaveCustomer,
  onDeleteCustomer,
  onRecordPaymentForCustomer,
  onSelectSale,
}) => {
  const [filter, setFilter] = useState<'owing' | 'all' | 'settled'>('owing');
  const [search, setSearch] = useState('');
  const [activeCustomerId, setActiveCustomerId] = useState<string | null>(initialCustomerId ?? null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);

  const cur = settings.currencyCode;
  const lang = settings.language;

  const enriched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .map((c) => ({
        customer: c,
        summary: customerSummaries.get(c.id) ?? { balance: 0, totalSpent: 0, orders: 0, lastDate: null },
      }))
      .filter(({ customer, summary }) => {
        if (filter === 'owing' && summary.balance <= 0) return false;
        if (filter === 'settled' && summary.balance > 0) return false;
        if (!q) return true;
        return (
          customer.name.toLowerCase().includes(q) ||
          (customer.phone ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.summary.balance - a.summary.balance);
  }, [customers, customerSummaries, filter, search]);

  const totalOwed = useMemo(() => {
    let sum = 0;
    for (const s of customerSummaries.values()) sum = roundMoney(sum + s.balance);
    return sum;
  }, [customerSummaries]);

  const activeCustomer = customers.find((c) => c.id === activeCustomerId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {t(lang, 'total_owed')}:{' '}
            <span className="font-mono font-semibold text-red-700 tabular-nums">
              {formatMoney(totalOwed, cur)}
            </span>
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            {t(lang, 'credit_title')}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowAddCustomer(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4 shrink-0" />
          {t(lang, 'add_customer')}
        </button>
      </div>

      <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg self-start sm:self-auto">
            {(
              [
                { id: 'owing', label: t(lang, 'owes_money') },
                { id: 'all', label: t(lang, 'all_customers') },
                { id: 'settled', label: t(lang, 'settled') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[34px] ${
                  filter === opt.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'search_customers')}
              className="w-full min-h-[40px] ps-9 pe-3 text-sm bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
        </div>

        {enriched.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-gray-900">
              {customers.length === 0 ? 'No customers yet' : 'No customers in this view'}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {customers.length === 0
                ? 'Customers are automatically added when you record a sale on credit or deposit.'
                : 'Try switching to All customers or clearing search.'}
            </p>
            {customers.length === 0 && (
              <button
                type="button"
                onClick={() => setShowAddCustomer(true)}
                className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Add customer
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {enriched.map(({ customer, summary }) => (
              <button
                key={customer.id}
                type="button"
                onClick={() => setActiveCustomerId(customer.id)}
                className="w-full text-start px-4 sm:px-5 py-4 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4 min-h-[68px]"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-gray-900 truncate">{customer.name}</div>
                  <div className="mt-0.5 text-xs text-gray-500 truncate">
                    {customer.phone || 'No phone saved'}
                    {' · '}
                    {summary.orders} {summary.orders === 1 ? t(lang, 'order_word') : t(lang, 'orders_word')}
                    {summary.lastDate ? ` · ${formatShortDate(summary.lastDate)}` : ''}
                  </div>
                </div>
                <div className="text-end shrink-0">
                  <div
                    className={`text-sm font-mono font-semibold tabular-nums ${
                      summary.balance > 0 ? 'text-red-700' : 'text-emerald-700'
                    }`}
                  >
                    {summary.balance > 0 ? formatMoney(summary.balance, cur) : t(lang, 'settled')}
                  </div>
                  <div className="mt-0.5 text-xs text-gray-500 font-mono tabular-nums">
                    {formatMoney(summary.totalSpent, cur)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {showAddCustomer && (
        <AddCustomerModal
          onClose={() => setShowAddCustomer(false)}
          onSave={(data) => {
            onSaveCustomer(data);
            setShowAddCustomer(false);
          }}
        />
      )}

      {activeCustomer && (
        <CustomerDetailModal
          customer={activeCustomer}
          settings={settings}
          summary={customerSummaries.get(activeCustomer.id) ?? { balance: 0, totalSpent: 0, orders: 0, lastDate: null }}
          sales={sales.filter((s) => s.customerId === activeCustomer.id)}
          onClose={() => setActiveCustomerId(null)}
          onRecordPayment={(amount, method, note) =>
            onRecordPaymentForCustomer(activeCustomer.id, amount, method, note)
          }
          onSelectSale={(sale) => {
            setActiveCustomerId(null);
            onSelectSale(sale);
          }}
          onDelete={() => {
            onDeleteCustomer(activeCustomer.id);
            setActiveCustomerId(null);
          }}
        />
      )}
    </div>
  );
};

interface AddCustomerModalProps {
  onClose: () => void;
  onSave: (data: Omit<Customer, 'id' | 'createdAt'>) => void;
}

const AddCustomerModal: React.FC<AddCustomerModalProps> = ({ onClose, onSave }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter the customer name.');
      return;
    }
    onSave({ name: name.trim(), phone: phone.trim() || undefined, note: note.trim() || undefined });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Add customer</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Full name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nadia Hassan"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">WhatsApp / phone (optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555 000 0000"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Pays every Friday"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg"
            />
          </div>
          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}
        </div>
        <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[42px] rounded-xl border border-gray-200 bg-white text-sm text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[42px] rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
          >
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

interface CustomerDetailModalProps {
  customer: Customer;
  settings: ShopSettings;
  summary: { balance: number; totalSpent: number; orders: number; lastDate: string | null };
  sales: Sale[];
  onClose: () => void;
  onRecordPayment: (amount: number, method: PaymentMethod, note?: string) => void;
  onSelectSale: (sale: Sale) => void;
  onDelete: () => void;
}

const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  customer,
  settings,
  summary,
  sales,
  onClose,
  onRecordPayment,
  onSelectSale,
  onDelete,
}) => {
  const [payAmount, setPayAmount] = useState(summary.balance > 0 ? String(summary.balance) : '');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payNote, setPayNote] = useState('');
  const [showPay, setShowPay] = useState(false);
  const [reminderText, setReminderText] = useState(() =>
    buildReminderText(customer, summary.balance, settings)
  );
  const [copiedReminder, setCopiedReminder] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setReminderText(buildReminderText(customer, summary.balance, settings));
    setPayAmount(summary.balance > 0 ? String(summary.balance) : '');
  }, [customer, summary.balance, settings]);

  const cur = settings.currencyCode;
  const symbol = getCurrency(cur).symbol;

  const handlePay = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(payAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    onRecordPayment(num, payMethod, payNote);
    setShowPay(false);
    setPayNote('');
  };

  const handleCopyReminder = async () => {
    const ok = await copyToClipboard(reminderText);
    if (ok) {
      setCopiedReminder(true);
      window.setTimeout(() => setCopiedReminder(false), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 truncate">{customer.name}</h2>
            <p className="text-xs text-gray-500 truncate">
              {customer.phone || 'No phone number'}
              {customer.note ? ` · ${customer.note}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Balance summary */}
          <div className="grid grid-cols-2 divide-x divide-gray-200 border border-gray-200 rounded-xl bg-gray-50/60">
            <div className="p-4">
              <div className="text-xs text-gray-500">{t(settings.language, 'balance_owed')}</div>
              <div
                className={`mt-1 text-xl font-mono font-bold tabular-nums ${
                  summary.balance > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {formatMoney(summary.balance, cur)}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-gray-500">{t(settings.language, 'total_spent')}</div>
              <div className="mt-1 text-xl font-mono font-bold text-gray-900 tabular-nums">
                {formatMoney(summary.totalSpent, cur)}
              </div>
            </div>
          </div>

          {summary.balance > 0 && (
            <div className="space-y-4">
              {!showPay ? (
                <button
                  type="button"
                  onClick={() => {
                    setPayAmount(String(summary.balance));
                    setShowPay(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-800"
                >
                  {t(settings.language, 'record_payment_received')}
                </button>
              ) : (
                <form onSubmit={handlePay} className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Amount ({symbol})</label>
                      <input
                        type="number"
                        step="any"
                        min="0.01"
                        max={summary.balance}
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
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 min-h-[40px] rounded-lg bg-[#0F5132] text-white text-sm font-medium"
                    >
                      Save payment
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPay(false)}
                      className="px-4 min-h-[40px] rounded-lg border border-gray-200 bg-white text-sm text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* One-tap polite reminder */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-gray-700">
                  {t(settings.language, 'polite_reminder')}
                </label>
                <textarea
                  rows={4}
                  value={reminderText}
                  onChange={(e) => setReminderText(e.target.value)}
                  className="w-full p-3 text-xs text-gray-800 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      window.location.href = buildWhatsAppUrl(customer.phone, reminderText);
                    }}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25]"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {t(settings.language, 'send_whatsapp')}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyReminder}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-900 hover:bg-gray-50"
                  >
                    {copiedReminder ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                    {copiedReminder ? t(settings.language, 'copied') : t(settings.language, 'copy_text')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* History */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-gray-700">Order &amp; receipt history</h3>
            {sales.length === 0 ? (
              <p className="text-xs text-gray-500">No sales linked to this customer yet.</p>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {sales.map((s) => {
                  const bal = getSaleBalance(s);
                  const st = getSaleStatus(s);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectSale(s)}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-3 bg-white hover:bg-gray-50 text-start"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-medium text-gray-900">
                          {s.receiptNumber} · {formatShortDate(s.date)}
                        </div>
                        <div className="text-xs text-gray-500 truncate">
                          {s.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="text-xs font-mono font-semibold text-gray-900 tabular-nums">
                          {formatMoney(s.total, cur)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            st === 'paid' ? 'text-emerald-700' : st === 'partial' ? 'text-amber-700' : 'text-red-700'
                          }`}
                        >
                          {st === 'paid' ? t(settings.language, 'paid') : `${t(settings.language, 'due')} ${formatMoney(bal, cur)}`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-gray-100">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-red-700 min-h-[36px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove customer from ledger
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-700 flex-1">
                  Remove customer? Past receipts stay saved.
                </span>
                <button
                  type="button"
                  onClick={onDelete}
                  className="px-3 min-h-[34px] rounded-md bg-red-700 text-white text-xs font-medium"
                >
                  Remove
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
