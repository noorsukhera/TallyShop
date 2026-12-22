import React, { useMemo, useState } from 'react';
import { FileSpreadsheet, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { formatMoney, getCurrency, roundMoney } from '../data/currencies';
import { t } from '../i18n/translations';
import type { Expense, ExpenseCategory, PaymentMethod, Sale, ShopSettings } from '../types';
import { exportProfitCSV, formatShortDate, getLocalDateInputValue, getSaleCost, getSaleNetRevenue, hasMissingItemCost } from '../utils/share';

interface ProfitViewProps {
  settings: ShopSettings;
  sales: Sale[];
  expenses: Expense[];
  daily: Array<{ label: string; dateKey: string; total: number; cost: number; expenses: number }>;
  onSaveExpense: (expense: Omit<Expense, 'id'> & { id?: string }) => void;
  onDeleteExpense: (id: string) => void;
  onOpenCatalog?: () => void;
}

type DateRange = 'today' | '7d' | '30d' | 'all';

const CATEGORY_KEYS: Array<{ id: ExpenseCategory; labelKey: Parameters<typeof t>[1] }> = [
  { id: 'supplies', labelKey: 'cat_supplies' },
  { id: 'transport', labelKey: 'cat_transport' },
  { id: 'packaging', labelKey: 'cat_packaging' },
  { id: 'rent', labelKey: 'cat_rent' },
  { id: 'staff', labelKey: 'cat_staff' },
  { id: 'marketing', labelKey: 'cat_marketing' },
  { id: 'other', labelKey: 'cat_other' },
];

function isInRange(iso: string, range: DateRange): boolean {
  if (range === 'all') return true;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  if (range === 'today') {
    return (
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate()
    );
  }
  const days = range === '7d' ? 7 : 30;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  return d.getTime() >= cutoff.getTime();
}

export const ProfitView: React.FC<ProfitViewProps> = ({
  settings,
  sales,
  expenses,
  daily,
  onSaveExpense,
  onDeleteExpense,
  onOpenCatalog,
}) => {
  const [range, setRange] = useState<DateRange>('30d');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);

  const lang = settings.language;
  const cur = settings.currencyCode;

  const categoryLabel = (cat: ExpenseCategory): string => {
    const found = CATEGORY_KEYS.find((c) => c.id === cat);
    return found ? t(lang, found.labelKey) : cat;
  };

  const rangedSales = useMemo(() => sales.filter((s) => isInRange(s.date, range)), [sales, range]);
  const rangedExpenses = useMemo(
    () => expenses.filter((e) => isInRange(e.date, range)),
    [expenses, range]
  );

  const revenue = useMemo(
    () => roundMoney(rangedSales.reduce((sum, s) => sum + getSaleNetRevenue(s), 0)),
    [rangedSales]
  );
  const totalItemCosts = useMemo(
    () => roundMoney(rangedSales.reduce((sum, s) => sum + getSaleCost(s), 0)),
    [rangedSales]
  );
  const totalExpenses = useMemo(
    () => roundMoney(rangedExpenses.reduce((sum, e) => sum + e.amount, 0)),
    [rangedExpenses]
  );
  const missingCostCount = useMemo(
    () => rangedSales.filter((s) => hasMissingItemCost(s)).length,
    [rangedSales]
  );
  const totalCosts = roundMoney(totalItemCosts + totalExpenses);
  const netProfit = roundMoney(revenue - totalCosts);
  const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 100) : null;

  const categoryTotals = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of rangedExpenses) {
      map.set(e.category, roundMoney((map.get(e.category) ?? 0) + e.amount));
    }
    return Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        pct: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [rangedExpenses, totalExpenses]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...rangedExpenses]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .filter((e) => {
        if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          (e.note ?? '').toLowerCase().includes(q) ||
          categoryLabel(e.category).toLowerCase().includes(q)
        );
      });
  }, [rangedExpenses, categoryFilter, search]);

  const maxBar = useMemo(
    () => Math.max(...daily.map((d) => Math.max(d.total, d.cost + d.expenses)), 1),
    [daily]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500">{t(lang, 'profit_subtitle')}</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            {t(lang, 'profit_title')}
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => exportProfitCSV(rangedSales, rangedExpenses, settings)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            {t(lang, 'export_profit_csv')}
          </button>
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {t(lang, 'add_expense')}
          </button>
        </div>
      </div>

      {/* Range filter */}
      <div className="flex items-center gap-1 p-1 bg-gray-200/70 rounded-lg w-fit overflow-x-auto">
        {(
          [
            { id: 'today', label: t(lang, 'range_today') },
            { id: '7d', label: t(lang, 'range_7d') },
            { id: '30d', label: t(lang, 'range_30d') },
            { id: 'all', label: t(lang, 'range_all') },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setRange(opt.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              range === opt.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* 4-metric P&L summary strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-gray-200 rounded-2xl overflow-hidden divide-y lg:divide-y-0 divide-x divide-gray-200">
        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">{t(lang, 'revenue')}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-gray-900 font-mono tabular-nums tracking-tight">
            {formatMoney(revenue, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500">
            {rangedSales.length} {rangedSales.length === 1 ? t(lang, 'order_word') : t(lang, 'orders_word')}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">{t(lang, 'costs_expenses_label')}</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-semibold text-amber-800 font-mono tabular-nums tracking-tight">
            {formatMoney(totalCosts, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500 truncate">
            {t(lang, 'item_cost_short')}: {formatMoney(totalItemCosts, cur)} · {t(lang, 'expenses_label')}: {formatMoney(totalExpenses, cur)}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">
            {netProfit >= 0 ? t(lang, 'net_profit') : t(lang, 'net_loss')}
          </div>
          <div
            className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatMoney(netProfit, cur)}
          </div>
          <div className="mt-1 text-xs text-gray-500">
            {t(lang, 'revenue')} − {t(lang, 'item_cost_short')} − {t(lang, 'expenses_label')}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="text-xs font-medium text-gray-500">{t(lang, 'profit_margin')}</div>
          <div
            className={`mt-1.5 text-xl sm:text-2xl font-semibold font-mono tabular-nums tracking-tight ${
              missingCostCount > 0 && totalItemCosts === 0
                ? 'text-amber-700'
                : netProfit >= 0
                ? 'text-gray-900'
                : 'text-red-700'
            }`}
          >
            {marginPct === null ? '—' : `${marginPct}%`}
          </div>
          <div className={`mt-1 text-xs ${missingCostCount > 0 ? 'text-amber-700' : 'text-gray-500'}`}>
            {missingCostCount > 0
              ? `${missingCostCount} ${missingCostCount === 1 ? t(lang, 'order_word') : t(lang, 'orders_word')} missing cost`
              : netProfit >= 0
              ? t(lang, 'net_profit')
              : t(lang, 'net_loss')}
          </div>
        </div>
      </section>

      {missingCostCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-900 leading-relaxed">
            <strong>{missingCostCount} {missingCostCount === 1 ? 'sale has' : 'sales have'} no item cost set</strong> — so profit margin can look like 100%. Add purchase, fabric, or making cost per item in Catalog or during Quick Sale (or record supplier purchases below).
          </p>
          {onOpenCatalog && (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="min-h-[36px] px-3.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100/60 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Add item costs
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Recorded Expenses list */}
        <section className="lg:col-span-8 bg-white border border-gray-200 rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-gray-900">{t(lang, 'expense_list')}</h2>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | ExpenseCategory)}
                className="min-h-[38px] px-3 text-xs font-medium border border-gray-200 rounded-lg bg-gray-50 text-gray-700 self-start sm:self-auto"
              >
                <option value="all">{t(lang, 'all')}</option>
                {CATEGORY_KEYS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(lang, c.labelKey)}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(lang, 'search_expenses')}
                className="w-full min-h-[42px] ps-9 pe-3 text-sm bg-gray-50 border border-gray-200 rounded-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
            </div>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-gray-900">{t(lang, 'no_expenses_yet')}</p>
              <p className="mt-1 text-xs text-gray-500">{t(lang, 'no_expenses_desc')}</p>
              <button
                type="button"
                onClick={() => setEditing('new')}
                className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25]"
              >
                <Plus className="w-4 h-4" />
                {t(lang, 'add_expense')}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredExpenses.map((exp) => (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setEditing(exp)}
                  className="w-full px-4 sm:px-5 py-3.5 hover:bg-gray-50 transition-colors flex items-center justify-between gap-4 text-start min-h-[64px]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-gray-900 truncate">{exp.title}</div>
                    <div className="mt-0.5 text-xs text-gray-500 truncate">
                      {categoryLabel(exp.category)} · {formatShortDate(exp.date)} ·{' '}
                      <span className="capitalize">{exp.method}</span>
                      {exp.note ? ` · ${exp.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-mono font-semibold text-amber-800 tabular-nums">
                      −{formatMoney(exp.amount, cur)}
                    </span>
                    <Pencil className="w-3.5 h-3.5 text-gray-400" />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right: 7-day comparison bars + category breakdown */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5">
            <h2 className="text-base font-semibold text-gray-900">{t(lang, 'rev_vs_exp')}</h2>
            <div className="mt-2 flex items-center gap-4 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0F5132]" />
                {t(lang, 'revenue')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600/75" />
                {t(lang, 'costs_expenses_label')}
              </span>
            </div>
            <div className="mt-4 h-36 flex items-end justify-between gap-2">
              {daily.map((day) => {
                const dayCostTotal = roundMoney(day.cost + day.expenses);
                const revPct = day.total > 0 ? Math.max(8, Math.round((day.total / maxBar) * 100)) : 3;
                const expPct = dayCostTotal > 0 ? Math.max(8, Math.round((dayCostTotal / maxBar) * 100)) : 3;
                return (
                  <div key={day.dateKey} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-0.5 h-full">
                      <div
                        title={`${t(lang, 'revenue')}: ${formatMoney(day.total, cur)}`}
                        className={`w-2.5 sm:w-3 rounded-t-sm ${day.total > 0 ? 'bg-[#0F5132]' : 'bg-gray-100'}`}
                        style={{ height: `${revPct}%` }}
                      />
                      <div
                        title={`${t(lang, 'costs_expenses_label')}: ${formatMoney(dayCostTotal, cur)}`}
                        className={`w-2.5 sm:w-3 rounded-t-sm ${dayCostTotal > 0 ? 'bg-amber-600/75' : 'bg-gray-100'}`}
                        style={{ height: `${expPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-gray-500">{day.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">{t(lang, 'expense_breakdown')}</h2>
            </div>
            {categoryTotals.length === 0 ? (
              <div className="p-5 text-xs text-gray-500">{t(lang, 'no_expenses_yet')}</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {categoryTotals.map((row) => (
                  <div key={row.category} className="px-4 sm:px-5 py-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-medium text-gray-900">{categoryLabel(row.category)}</span>
                      <span className="font-mono text-gray-700 tabular-nums">
                        {formatMoney(row.amount, cur)} · {row.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600/75 rounded-full"
                        style={{ width: `${Math.max(4, row.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {editing && (
        <ExpenseEditorModal
          settings={settings}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(data) => {
            onSaveExpense(data);
            setEditing(null);
          }}
          onDelete={(id) => {
            onDeleteExpense(id);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
};

interface ExpenseEditorModalProps {
  settings: ShopSettings;
  initial?: Expense;
  onClose: () => void;
  onSave: (data: Omit<Expense, 'id'> & { id?: string }) => void;
  onDelete: (id: string) => void;
}

const ExpenseEditorModal: React.FC<ExpenseEditorModalProps> = ({
  settings,
  initial,
  onClose,
  onSave,
  onDelete,
}) => {
  const lang = settings.language;
  const symbol = getCurrency(settings.currencyCode).symbol;
  const todayStr = getLocalDateInputValue();

  const [title, setTitle] = useState(initial?.title ?? '');
  const [amount, setAmount] = useState(initial ? String(initial.amount) : '');
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? 'supplies');
  const [method, setMethod] = useState<PaymentMethod>(initial?.method ?? 'cash');
  const [dateStr, setDateStr] = useState(
    initial ? getLocalDateInputValue(new Date(initial.date)) : todayStr
  );
  const [note, setNote] = useState(initial?.note ?? '');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim()) {
      setError('Enter a short description for this expense.');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter a valid amount greater than 0.');
      return;
    }
    const isoDate = dateStr ? new Date(`${dateStr}T12:00:00`).toISOString() : new Date().toISOString();
    onSave({
      id: initial?.id,
      title: title.trim(),
      amount: roundMoney(numericAmount),
      category,
      method,
      date: isoDate,
      note: note.trim() || undefined,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            {initial ? t(lang, 'edit_expense') : t(lang, 'add_expense')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              {t(lang, 'expense_title_label')}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Flour restock, delivery fuel, electricity"
              autoFocus
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {t(lang, 'expense_amount_label')} ({symbol})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {t(lang, 'expense_date_label')}
              </label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {t(lang, 'expense_category_label')}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white"
              >
                {CATEGORY_KEYS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(lang, c.labelKey)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                {t(lang, 'expense_method_label')}
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white"
              >
                <option value="cash">Cash</option>
                <option value="mobile">Mobile money / UPI</option>
                <option value="transfer">Bank transfer</option>
                <option value="card">Card</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              {t(lang, 'expense_note_label')}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Supplier name or receipt reference"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg"
            />
          </div>

          {error && <p className="text-xs text-red-700 font-medium">{error}</p>}

          {initial && (
            <div className="pt-2 border-t border-gray-100">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-red-700 min-h-[36px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {t(lang, 'delete')}
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-700 flex-1">{t(lang, 'delete_expense_confirm')}</span>
                  <button
                    type="button"
                    onClick={() => onDelete(initial.id)}
                    className="px-3 min-h-[34px] rounded-md bg-red-700 text-white text-xs font-medium"
                  >
                    {t(lang, 'confirm')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 min-h-[34px] rounded-md border border-gray-200 text-xs text-gray-700"
                  >
                    {t(lang, 'cancel')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-4 border-t border-gray-200 bg-gray-50 flex gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700"
          >
            {t(lang, 'cancel')}
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
          >
            {t(lang, 'save_expense')}
          </button>
        </div>
      </form>
    </div>
  );
};
