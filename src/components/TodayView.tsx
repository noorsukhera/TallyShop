import React, { useMemo, useState } from 'react';
import { ArrowRight, Plus, QrCode, Search } from 'lucide-react';
import { formatMoney } from '../data/currencies';
import { t } from '../i18n/translations';
import type { Customer, PaymentStatus, Sale, ShopSettings } from '../types';
import { formatShortDate, getSaleBalance, getSaleStatus } from '../utils/share';

interface TodayViewProps {
  settings: ShopSettings;
  sales: Sale[];
  customers: Customer[];
  metrics: {
    todaySales: number;
    todayCollected: number;
    todayCost: number;
    todayExpenses: number;
    todayProfit: number;
    todayMarginPct: number | null;
    todayOrders: number;
    todayMissingCostCount: number;
    totalOutstanding: number;
    openAccounts: number;
    daily: Array<{ label: string; dateKey: string; total: number; cost: number; expenses: number }>;
  };
  customerSummaries: Map<string, { balance: number; totalSpent: number; orders: number; lastDate: string | null }>;
  hasProducts?: boolean;
  onNewSale: () => void;
  onReceiveOrder?: () => void;
  onSelectSale: (sale: Sale) => void;
  onOpenCredit: (customerId?: string) => void;
  onOpenProfit: () => void;
  onOpenCatalog?: () => void;
  onOpenSettings?: () => void;
  onOpenGuide?: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  settings,
  sales,
  customers,
  metrics,
  customerSummaries,
  hasProducts = true,
  onNewSale,
  onReceiveOrder,
  onSelectSale,
  onOpenCredit,
  onOpenProfit,
  onOpenCatalog,
  onOpenSettings,
  onOpenGuide,
}) => {
  const [filter, setFilter] = useState<'all' | PaymentStatus>('all');
  const [search, setSearch] = useState('');

  const lang = settings.language;
  const cur = settings.currencyCode;

  const statusMeta: Record<PaymentStatus, { label: string; color: string }> = {
    paid: { label: t(lang, 'paid'), color: 'text-emerald-700' },
    partial: { label: t(lang, 'partial'), color: 'text-amber-700' },
    unpaid: { label: t(lang, 'unpaid'), color: 'text-red-700' },
  };

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      const status = getSaleStatus(s);
      if (filter !== 'all' && status !== filter) return false;
      if (!q) return true;
      return (
        s.customerName.toLowerCase().includes(q) ||
        s.receiptNumber.toLowerCase().includes(q) ||
        s.items.some((item) => item.name.toLowerCase().includes(q))
      );
    });
  }, [sales, filter, search]);

  const owingCustomers = useMemo(() => {
    return customers
      .map((c) => ({
        customer: c,
        balance: customerSummaries.get(c.id)?.balance ?? 0,
      }))
      .filter((row) => row.balance > 0)
      .sort((a, b) => b.balance - a.balance)
      .slice(0, 5);
  }, [customers, customerSummaries]);

  const maxDayTotal = useMemo(() => Math.max(...metrics.daily.map((d) => d.total), 1), [metrics.daily]);
  const weekTotal = useMemo(() => metrics.daily.reduce((sum, d) => sum + d.total, 0), [metrics.daily]);

  return (
    <div className="space-y-6">
      {/* Top heading row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {new Date().toLocaleDateString(lang || undefined, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
            {settings.location ? ` · ${settings.location}` : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            {settings.shopName || 'My Shop'}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onReceiveOrder && (
            <button
              type="button"
              onClick={onReceiveOrder}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 active:scale-[0.99] transition whitespace-nowrap shrink-0"
            >
              <QrCode className="w-4 h-4 shrink-0 text-[#0F5132]" />
              Scan order
            </button>
          )}
          <button
            type="button"
            onClick={onNewSale}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] active:scale-[0.99] transition whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {t(lang, 'new_sale')}
          </button>
        </div>
      </div>

      {sales.length === 0 && onOpenCatalog && onOpenSettings && (
        <section className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-gray-900">{t(lang, 'quick_start_order')}</h2>
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="text-xs font-medium text-[#0F5132] hover:underline whitespace-nowrap"
              >
                {t(lang, 'full_guide')}
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-start">
            <button
              type="button"
              onClick={onOpenSettings}
              className="p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <div className="text-xs font-semibold text-gray-900">1. {t(lang, 'nav_shop_full')}</div>
              <p className="mt-0.5 text-xs text-gray-500">{t(lang, 'currency_label')} · {t(lang, 'language')}</p>
            </button>
            <button
              type="button"
              onClick={onOpenCatalog}
              className={`p-3 rounded-xl border transition-colors ${
                !hasProducts ? 'border-[#0F5132] bg-[#0F5132]/[0.03]' : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="text-xs font-semibold text-gray-900">2. {t(lang, 'catalog_title')}</div>
              <p className="mt-0.5 text-xs text-gray-500">{t(lang, 'add_item')} · {t(lang, 'suggest_images')}</p>
            </button>
            <button
              type="button"
              onClick={onNewSale}
              className="p-3 rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <div className="text-xs font-semibold text-gray-900">3. {t(lang, 'record_first_sale')}</div>
              <p className="mt-0.5 text-xs text-gray-500">{t(lang, 'send_whatsapp')}</p>
            </button>
          </div>
        </section>
      )}

      {/* 4-metric horizontal summary strip */}
      <section
        aria-label="Shop summary"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-gray-200 rounded-2xl overflow-hidden divide-y lg:divide-y-0 divide-x divide-gray-200"
      >
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">{t(lang, 'today_sales')}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-gray-900 font-mono tabular-nums tracking-tight">
            {formatMoney(metrics.todaySales, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500">
            {metrics.todayOrders} {metrics.todayOrders === 1 ? t(lang, 'order_word') : t(lang, 'orders_word')}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">{t(lang, 'cash_collected')}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-emerald-700 font-mono tabular-nums tracking-tight">
            {formatMoney(metrics.todayCollected, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500">{t(lang, 'all_payment_methods')}</div>
        </div>

        <button
          type="button"
          onClick={() => onOpenCredit()}
          className="p-4 sm:p-5 text-start hover:bg-gray-50 transition-colors"
        >
          <div className="text-xs font-medium text-gray-500">{t(lang, 'total_owed')}</div>
          <div
            className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              metrics.totalOutstanding > 0 ? 'text-red-700' : 'text-gray-900'
            }`}
          >
            {formatMoney(metrics.totalOutstanding, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500">
            {metrics.openAccounts} {metrics.openAccounts === 1 ? t(lang, 'customer_word') : t(lang, 'customers_word')}
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenProfit}
          className="p-4 sm:p-5 text-start hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500">{t(lang, 'net_profit_today')}</span>
            {metrics.todayMarginPct !== null && (
              <span
                className={`text-[11px] font-mono font-semibold tabular-nums ${
                  metrics.todayMissingCostCount > 0 && metrics.todayCost === 0
                    ? 'text-amber-700'
                    : metrics.todayProfit >= 0
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {metrics.todayMarginPct}%
              </span>
            )}
          </div>
          <div
            className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              metrics.todayProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatMoney(metrics.todayProfit, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500 truncate">
            {metrics.todayCost > 0 ? (
              <>
                {t(lang, 'item_cost_short')}: <span className="font-mono tabular-nums">{formatMoney(metrics.todayCost, cur)}</span> · {t(lang, 'expenses_label')}: <span className="font-mono tabular-nums">{formatMoney(metrics.todayExpenses, cur)}</span>
              </>
            ) : metrics.todayOrders > 0 && metrics.todayMissingCostCount > 0 ? (
              <span className="text-amber-700">
                {t(lang, 'no_item_cost_short')} · {t(lang, 'expenses_label')}: <span className="font-mono tabular-nums">{formatMoney(metrics.todayExpenses, cur)}</span>
              </span>
            ) : (
              <>
                {t(lang, 'expenses_label')}: <span className="font-mono tabular-nums">{formatMoney(metrics.todayExpenses, cur)}</span>
              </>
            )}
          </div>
        </button>
      </section>

      {/* Main 2-column workspace on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900">{t(lang, 'sales_receipts')}</h2>
              <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg self-start sm:self-auto">
                {(['all', 'unpaid', 'partial', 'paid'] as const).map((key) => {
                  const active = filter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                        active ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {t(lang, key)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(lang, 'search_sales')}
                className="w-full min-h-[42px] ps-9 pe-3 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
            </div>
          </div>

          {filteredSales.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-gray-900">
                {sales.length === 0 ? t(lang, 'no_sales_yet') : t(lang, 'no_sales_match')}
              </p>
              {sales.length === 0 && (
                <button
                  type="button"
                  onClick={onNewSale}
                  className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25]"
                >
                  <Plus className="w-4 h-4" />
                  {t(lang, 'record_first_sale')}
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredSales.map((sale) => {
                const status = getSaleStatus(sale);
                const balance = getSaleBalance(sale);
                const meta = statusMeta[status];
                const summary = sale.items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
                return (
                  <button
                    key={sale.id}
                    type="button"
                    onClick={() => onSelectSale(sale)}
                    className="w-full text-start px-4 sm:px-5 py-3.5 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4 min-h-[64px]"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900 truncate">
                          {sale.customerName}
                        </span>
                        <span className="text-xs font-mono text-gray-400">{sale.receiptNumber}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-gray-500 truncate">
                        {formatShortDate(sale.date)} · {summary}
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <div className="text-sm font-mono font-semibold text-gray-900 tabular-nums">
                        {formatMoney(sale.total, cur)}
                      </div>
                      <div className={`mt-0.5 text-xs font-medium ${meta.color}`}>
                        {status === 'paid'
                          ? meta.label
                          : `${meta.label} · ${t(lang, 'due')} ${formatMoney(balance, cur)}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900">{t(lang, 'seven_day_sales')}</h2>
              <span className="text-xs font-mono text-gray-500 tabular-nums">
                {formatMoney(weekTotal, cur)}
              </span>
            </div>
            <div className="mt-4 h-36 flex items-end justify-between gap-2">
              {metrics.daily.map((day, idx) => {
                const pct = day.total > 0 ? Math.max(10, Math.round((day.total / maxDayTotal) * 100)) : 4;
                const isToday = idx === metrics.daily.length - 1;
                return (
                  <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div
                      title={`${day.label}: ${formatMoney(day.total, cur)}`}
                      className={`w-full max-w-[30px] rounded-t-md transition-all ${
                        day.total === 0 ? 'bg-gray-100' : isToday ? 'bg-[#0F5132]' : 'bg-[#0F5132]/30'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                    <span className={`text-[11px] ${isToday ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900">{t(lang, 'open_balances')}</h2>
              <button
                type="button"
                onClick={() => onOpenCredit()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F5132] hover:underline whitespace-nowrap shrink-0"
              >
                {t(lang, 'view_ledger')}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {owingCustomers.length === 0 ? (
              <div className="p-5 text-xs text-gray-500">{t(lang, 'settled')}</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {owingCustomers.map(({ customer, balance }) => (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => onOpenCredit(customer.id)}
                    className="w-full px-4 sm:px-5 py-3 flex items-center justify-between gap-3 hover:bg-gray-50 text-start transition-colors min-h-[52px]"
                  >
                    <span className="text-sm font-medium text-gray-900 truncate">{customer.name}</span>
                    <span className="text-sm font-mono font-semibold text-red-700 tabular-nums shrink-0">
                      {formatMoney(balance, cur)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
