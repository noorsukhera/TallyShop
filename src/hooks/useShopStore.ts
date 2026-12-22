import { useCallback, useEffect, useMemo, useState } from 'react';
import { roundMoney } from '../data/currencies';
import { createSampleShopState, EMPTY_SHOP_STATE } from '../data/seed';
import type { AppState, Customer, Expense, PaymentMethod, Product, Sale, SaleItem, ShopSettings } from '../types';
import { generateId, getNextReceiptNumber, getSaleBalance, getSaleCost, getSaleNetRevenue, hasMissingItemCost } from '../utils/share';

const STORAGE_KEY = 'tallyshop_state_v1';

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_SHOP_STATE;
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.sales) || !Array.isArray(parsed.products) || !Array.isArray(parsed.customers)) {
      return EMPTY_SHOP_STATE;
    }
    return {
      ...parsed,
      settings: {
        ...parsed.settings,
        language: parsed.settings.language ?? 'en',
      },
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      onboardingDone: parsed.onboardingDone ?? true,
      shopConfigured: parsed.shopConfigured ?? true,
      guideBannerDismissed: parsed.guideBannerDismissed ?? false,
    };
  } catch {
    return EMPTY_SHOP_STATE;
  }
}

export interface NewSaleInput {
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  items: SaleItem[];
  discount: number;
  taxPercent: number;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  note?: string;
  saveCustomer?: boolean;
}

export function useShopStore() {
  const [state, setState] = useState<AppState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Handle storage quota silently
    }
  }, [state]);

  const updateSettings = useCallback((patch: Partial<ShopSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      shopConfigured:
        patch.shopName !== undefined
          ? patch.shopName.trim().length > 0 && patch.shopName.trim() !== 'My Shop'
          : prev.shopConfigured,
    }));
  }, []);

  const completeOnboarding = useCallback((patch?: Partial<ShopSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: patch ? { ...prev.settings, ...patch } : prev.settings,
      onboardingDone: true,
      shopConfigured: patch?.shopName ? true : prev.shopConfigured,
      guideBannerDismissed: false,
    }));
  }, []);

  const reopenOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      onboardingDone: false,
    }));
  }, []);

  const dismissGuideBanner = useCallback(() => {
    setState((prev) => ({
      ...prev,
      guideBannerDismissed: true,
    }));
  }, []);

  const upsertProduct = useCallback((product: Omit<Product, 'id' | 'createdAt'> & { id?: string }) => {
    setState((prev) => {
      if (product.id) {
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id === product.id ? { ...p, ...product } : p
          ),
        };
      }
      const next: Product = {
        ...product,
        id: generateId('prod'),
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        products: [next, ...prev.products],
      };
    });
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const upsertCustomer = useCallback((customer: Omit<Customer, 'id' | 'createdAt'> & { id?: string }): Customer => {
    const id = customer.id ?? generateId('cust');
    const record: Customer = {
      id,
      name: customer.name.trim(),
      phone: customer.phone?.trim() || undefined,
      note: customer.note?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => {
      const exists = prev.customers.some((c) => c.id === id);
      if (exists) {
        return {
          ...prev,
          customers: prev.customers.map((c) =>
            c.id === id ? { ...c, name: record.name, phone: record.phone, note: record.note } : c
          ),
        };
      }
      return {
        ...prev,
        customers: [record, ...prev.customers],
      };
    });
    return record;
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
  }, []);

  const recordSale = useCallback((input: NewSaleInput): Sale => {
    const subtotal = roundMoney(
      input.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    );
    const discount = Math.min(subtotal, Math.max(0, roundMoney(input.discount)));
    const taxable = Math.max(0, roundMoney(subtotal - discount));
    const taxAmount = roundMoney((taxable * Math.max(0, input.taxPercent)) / 100);
    const total = roundMoney(taxable + taxAmount);
    const paid = Math.min(total, Math.max(0, roundMoney(input.amountPaid)));
    const now = new Date().toISOString();

    const trimmedName = input.customerName.trim() || 'Walk-in Customer';
    const trimmedPhone = input.customerPhone?.trim() || undefined;
    const existingCustomer =
      !input.customerId && trimmedName !== 'Walk-in Customer'
        ? state.customers.find((c) => c.name.toLowerCase() === trimmedName.toLowerCase())
        : undefined;
    const shouldCreateCustomer =
      !input.customerId &&
      !existingCustomer &&
      trimmedName !== 'Walk-in Customer' &&
      Boolean(input.saveCustomer || paid < total);
    const newCustomer: Customer | null = shouldCreateCustomer
      ? {
          id: generateId('cust'),
          name: trimmedName,
          phone: trimmedPhone,
          createdAt: now,
        }
      : null;
    const resolvedCustomerId = input.customerId ?? existingCustomer?.id ?? newCustomer?.id;

    const createdSale: Sale = {
      id: generateId('sale'),
      receiptNumber: getNextReceiptNumber(state.sales),
      date: now,
      customerId: resolvedCustomerId,
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      items: input.items.map((item) => ({
        ...item,
        unitCost:
          typeof item.unitCost === 'number' && Number.isFinite(item.unitCost)
            ? roundMoney(Math.max(0, item.unitCost))
            : undefined,
      })),
      subtotal,
      discount,
      taxPercent: input.taxPercent,
      taxAmount,
      total,
      amountPaid: paid,
      payments:
        paid > 0
          ? [{ id: generateId('pay'), amount: paid, method: input.paymentMethod, date: now }]
          : [],
      note: input.note?.trim() || undefined,
    };

    setState((prev) => {
      let nextCustomers = prev.customers;
      if (newCustomer && !prev.customers.some((c) => c.id === newCustomer.id)) {
        nextCustomers = [newCustomer, ...prev.customers];
      } else if (existingCustomer && trimmedPhone && !existingCustomer.phone) {
        nextCustomers = prev.customers.map((c) =>
          c.id === existingCustomer.id ? { ...c, phone: trimmedPhone } : c
        );
      }

      const qtyByProduct = new Map<string, number>();
      for (const item of input.items) {
        if (item.productId) {
          qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.quantity);
        }
      }

      const nextProducts = prev.products.map((p) => {
        const used = qtyByProduct.get(p.id);
        if (used && p.stock !== null) {
          return { ...p, stock: Math.max(0, p.stock - used) };
        }
        return p;
      });

      return {
        ...prev,
        customers: nextCustomers,
        products: nextProducts,
        sales: [createdSale, ...prev.sales],
      };
    });

    return createdSale;
  }, [state.customers, state.sales]);

  const recordPaymentOnSale = useCallback((saleId: string, amount: number, method: PaymentMethod, note?: string) => {
    const cleanAmount = roundMoney(Math.max(0, amount));
    if (cleanAmount <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => {
        if (s.id !== saleId) return s;
        const remaining = getSaleBalance(s);
        const applied = Math.min(remaining, cleanAmount);
        if (applied <= 0) return s;
        return {
          ...s,
          amountPaid: roundMoney(s.amountPaid + applied),
          payments: [
            ...s.payments,
            { id: generateId('pay'), amount: applied, method, date: now, note: note?.trim() || undefined },
          ],
        };
      }),
    }));
  }, []);

  const recordPaymentForCustomer = useCallback((customerId: string, amount: number, method: PaymentMethod, note?: string) => {
    let remainingToApply = roundMoney(Math.max(0, amount));
    if (remainingToApply <= 0) return;
    const now = new Date().toISOString();
    setState((prev) => {
      const oldestFirst = [...prev.sales]
        .filter((s) => s.customerId === customerId && getSaleBalance(s) > 0)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      const updates = new Map<string, Sale>();
      for (const sale of oldestFirst) {
        if (remainingToApply <= 0) break;
        const balance = getSaleBalance(sale);
        const applied = roundMoney(Math.min(balance, remainingToApply));
        if (applied > 0) {
          updates.set(sale.id, {
            ...sale,
            amountPaid: roundMoney(sale.amountPaid + applied),
            payments: [
              ...sale.payments,
              { id: generateId('pay'), amount: applied, method, date: now, note: note?.trim() || 'Ledger payment' },
            ],
          });
          remainingToApply = roundMoney(remainingToApply - applied);
        }
      }

      return {
        ...prev,
        sales: prev.sales.map((s) => updates.get(s.id) ?? s),
      };
    });
  }, []);

  const deleteSale = useCallback((saleId: string, restoreStock = true) => {
    setState((prev) => {
      const target = prev.sales.find((s) => s.id === saleId);
      if (!target) return prev;
      let nextProducts = prev.products;
      if (restoreStock) {
        const qtyMap = new Map<string, number>();
        for (const item of target.items) {
          if (item.productId) {
            qtyMap.set(item.productId, (qtyMap.get(item.productId) ?? 0) + item.quantity);
          }
        }
        nextProducts = prev.products.map((p) => {
          const added = qtyMap.get(p.id);
          if (added && p.stock !== null) {
            return { ...p, stock: p.stock + added };
          }
          return p;
        });
      }
      return {
        ...prev,
        products: nextProducts,
        sales: prev.sales.filter((s) => s.id !== saleId),
      };
    });
  }, []);

  const upsertExpense = useCallback((expense: Omit<Expense, 'id'> & { id?: string }) => {
    setState((prev) => {
      const current = prev.expenses ?? [];
      if (expense.id) {
        return {
          ...prev,
          expenses: current.map((e) => (e.id === expense.id ? { ...e, ...expense } : e)),
        };
      }
      const created: Expense = {
        ...expense,
        id: generateId('exp'),
      };
      return {
        ...prev,
        expenses: [created, ...current],
      };
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      expenses: (prev.expenses ?? []).filter((e) => e.id !== id),
    }));
  }, []);

  const importStateJson = useCallback((raw: string): boolean => {
    try {
      const parsed = JSON.parse(raw) as AppState;
      if (!parsed || !parsed.settings || !Array.isArray(parsed.products) || !Array.isArray(parsed.customers) || !Array.isArray(parsed.sales)) {
        return false;
      }
      setState({
        ...parsed,
        settings: { ...parsed.settings, language: parsed.settings.language ?? 'en' },
        expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
        onboardingDone: parsed.onboardingDone ?? true,
        shopConfigured: parsed.shopConfigured ?? true,
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const startFreshShop = useCallback(() => {
    setState(EMPTY_SHOP_STATE);
  }, []);

  const loadSampleShop = useCallback(() => {
    setState(createSampleShopState());
  }, []);

  const customerSummaries = useMemo(() => {
    const map = new Map<string, { balance: number; totalSpent: number; orders: number; lastDate: string | null }>();
    for (const c of state.customers) {
      map.set(c.id, { balance: 0, totalSpent: 0, orders: 0, lastDate: null });
    }
    for (const s of state.sales) {
      if (!s.customerId) continue;
      const entry = map.get(s.customerId) ?? { balance: 0, totalSpent: 0, orders: 0, lastDate: null };
      entry.balance = roundMoney(entry.balance + getSaleBalance(s));
      entry.totalSpent = roundMoney(entry.totalSpent + s.total);
      entry.orders += 1;
      if (!entry.lastDate || new Date(s.date).getTime() > new Date(entry.lastDate).getTime()) {
        entry.lastDate = s.date;
      }
      map.set(s.customerId, entry);
    }
    return map;
  }, [state.customers, state.sales]);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    const expenses = state.expenses ?? [];
    let todaySales = 0;
    let todayNetRevenue = 0;
    let todayCollected = 0;
    let todayCost = 0;
    let todayExpenses = 0;
    let todayOrders = 0;
    let todayMissingCostCount = 0;
    let totalOutstanding = 0;
    let openAccounts = 0;

    for (const s of state.sales) {
      const d = new Date(s.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (key === todayKey) {
        todaySales = roundMoney(todaySales + s.total);
        todayNetRevenue = roundMoney(todayNetRevenue + getSaleNetRevenue(s));
        todayCost = roundMoney(todayCost + getSaleCost(s));
        todayOrders += 1;
        if (hasMissingItemCost(s)) todayMissingCostCount += 1;
      }
      for (const p of s.payments) {
        const pd = new Date(p.date);
        const pk = `${pd.getFullYear()}-${pd.getMonth()}-${pd.getDate()}`;
        if (pk === todayKey) {
          todayCollected = roundMoney(todayCollected + p.amount);
        }
      }
      totalOutstanding = roundMoney(totalOutstanding + getSaleBalance(s));
    }

    for (const exp of expenses) {
      const ed = new Date(exp.date);
      const ek = `${ed.getFullYear()}-${ed.getMonth()}-${ed.getDate()}`;
      if (ek === todayKey) {
        todayExpenses = roundMoney(todayExpenses + exp.amount);
      }
    }

    const activeCustomerIds = new Set(state.customers.map((c) => c.id));
    for (const [custId, summary] of customerSummaries.entries()) {
      if (summary.balance > 0 && activeCustomerIds.has(custId)) openAccounts += 1;
    }

    // 7-day trend
    const daily: Array<{ label: string; dateKey: string; total: number; cost: number; expenses: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      daily.push({
        label: d.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
        dateKey: dk,
        total: 0,
        cost: 0,
        expenses: 0,
      });
    }
    for (const s of state.sales) {
      const d = new Date(s.date);
      const dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const bucket = daily.find((b) => b.dateKey === dk);
      if (bucket) {
        bucket.total = roundMoney(bucket.total + getSaleNetRevenue(s));
        bucket.cost = roundMoney(bucket.cost + getSaleCost(s));
      }
    }
    for (const exp of expenses) {
      const d = new Date(exp.date);
      const dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const bucket = daily.find((b) => b.dateKey === dk);
      if (bucket) {
        bucket.expenses = roundMoney(bucket.expenses + exp.amount);
      }
    }

    const todayProfit = roundMoney(todayNetRevenue - todayCost - todayExpenses);
    const todayMarginPct = todayNetRevenue > 0 ? Math.round((todayProfit / todayNetRevenue) * 100) : null;

    return {
      todaySales,
      todayCollected,
      todayCost,
      todayExpenses,
      todayProfit,
      todayMarginPct,
      todayOrders,
      todayMissingCostCount,
      totalOutstanding,
      openAccounts,
      daily,
    };
  }, [state.sales, state.expenses, state.customers, customerSummaries]);

  return {
    state,
    metrics,
    customerSummaries,
    updateSettings,
    completeOnboarding,
    reopenOnboarding,
    dismissGuideBanner,
    upsertProduct,
    deleteProduct,
    upsertCustomer,
    deleteCustomer,
    upsertExpense,
    deleteExpense,
    recordSale,
    recordPaymentOnSale,
    recordPaymentForCustomer,
    deleteSale,
    importStateJson,
    startFreshShop,
    loadSampleShop,
  };
}
