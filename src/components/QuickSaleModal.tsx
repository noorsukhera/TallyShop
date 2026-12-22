import React, { useMemo, useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { formatMoney, getCurrency, roundMoney } from '../data/currencies';
import type { NewSaleInput } from '../hooks/useShopStore';
import type { Customer, PaymentMethod, Product, SaleItem, SharedOrderPayload, ShopSettings } from '../types';
import { ProductImage } from './ProductImage';

interface QuickSaleModalProps {
  settings: ShopSettings;
  products: Product[];
  customers: Customer[];
  initialOrder?: SharedOrderPayload | null;
  onClose: () => void;
  onSave: (input: NewSaleInput) => void;
}

type PayMode = 'paid' | 'partial' | 'unpaid';

export const QuickSaleModal: React.FC<QuickSaleModalProps> = ({
  settings,
  products,
  customers,
  initialOrder,
  onClose,
  onSave,
}) => {
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const [entryMode, setEntryMode] = useState<'catalog' | 'custom'>(
    activeProducts.length > 0 ? 'catalog' : 'custom'
  );
  const [items, setItems] = useState<SaleItem[]>(() => {
    if (!initialOrder) return [];
    return initialOrder.items.map((oItem) => {
      const matched =
        (oItem.id ? products.find((p) => p.id === oItem.id) : undefined) ??
        products.find((p) => p.name.toLowerCase() === oItem.name.toLowerCase());
      return {
        productId: matched?.id,
        name: matched?.name ?? oItem.name,
        unitPrice: matched?.price ?? oItem.price,
        unitCost: typeof matched?.costPrice === 'number' ? matched.costPrice : undefined,
        quantity: Math.max(1, Math.round(oItem.qty)),
      };
    });
  });
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customCost, setCustomCost] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [editingCostIdx, setEditingCostIdx] = useState<number | null>(null);

  const [selectedCustomerId, setSelectedCustomerId] = useState(() => {
    if (!initialOrder) return '';
    const match = customers.find(
      (c) => c.name.toLowerCase() === initialOrder.n.toLowerCase()
    );
    return match?.id ?? '';
  });
  const [customerName, setCustomerName] = useState(() => {
    if (!initialOrder || initialOrder.n === 'Walk-in Customer') return '';
    return initialOrder.n;
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    if (!initialOrder) return '';
    const match = customers.find(
      (c) => c.name.toLowerCase() === initialOrder.n.toLowerCase()
    );
    return match?.phone ?? '';
  });

  const [payMode, setPayMode] = useState<PayMode>('paid');
  const [depositInput, setDepositInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [discountInput, setDiscountInput] = useState('');
  const [note, setNote] = useState(() => initialOrder?.t ?? '');
  const [error, setError] = useState('');

  const cur = settings.currencyCode;
  const currencySymbol = getCurrency(cur).symbol;

  const subtotal = useMemo(
    () => roundMoney(items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)),
    [items]
  );
  const discount = Math.min(subtotal, Math.max(0, roundMoney(Number(discountInput) || 0)));
  const taxable = Math.max(0, roundMoney(subtotal - discount));
  const taxPercent = settings.defaultTaxPercent || 0;
  const taxAmount = roundMoney((taxable * taxPercent) / 100);
  const total = roundMoney(taxable + taxAmount);

  const amountPaid = useMemo(() => {
    if (payMode === 'paid') return total;
    if (payMode === 'unpaid') return 0;
    return Math.min(total, Math.max(0, roundMoney(Number(depositInput) || 0)));
  }, [payMode, total, depositInput]);

  const balanceDue = Math.max(0, roundMoney(total - amountPaid));
  const totalCost = useMemo(
    () => roundMoney(items.reduce((sum, item) => sum + Math.max(0, item.unitCost ?? 0) * item.quantity, 0)),
    [items]
  );
  const hasAnyCostSet = items.some((i) => typeof i.unitCost === 'number');
  const hasAnyMissingCost = items.some((i) => i.unitCost === undefined || i.unitCost === null);
  const estProfit = roundMoney(taxable - totalCost);
  const estMarginPct = taxable > 0 ? Math.round((estProfit / taxable) * 100) : null;

  const addCatalogItem = (product: Product) => {
    setError('');
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        return prev.map((i, k) => (k === idx ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: product.price,
          unitCost: typeof product.costPrice === 'number' ? product.costPrice : undefined,
          quantity: 1,
        },
      ];
    });
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(customPrice);
    const qty = Math.max(1, Math.round(Number(customQty) || 1));
    if (!Number.isFinite(price) || price <= 0) {
      setError('Enter a valid price above 0.');
      return;
    }
    const parsedCost = customCost.trim() === '' ? undefined : Number(customCost);
    if (parsedCost !== undefined && (!Number.isFinite(parsedCost) || parsedCost < 0)) {
      setError('Enter a valid item cost (0 or higher), or leave it blank.');
      return;
    }
    const name = customName.trim() || 'Quick Item';
    setError('');
    setItems((prev) => [
      ...prev,
      {
        name,
        unitPrice: roundMoney(price),
        unitCost: parsedCost !== undefined ? roundMoney(parsedCost) : undefined,
        quantity: qty,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomCost('');
    setCustomQty('1');
  };

  const updateItemCost = (index: number, raw: string) => {
    const cleaned = raw.trim();
    const parsed = cleaned === '' ? undefined : Number(cleaned);
    setItems((prev) =>
      prev.map((item, idx) =>
        idx === index
          ? {
              ...item,
              unitCost:
                parsed !== undefined && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined,
            }
          : item
      )
    );
  };

  const updateQty = (index: number, delta: number) => {
    setItems((prev) => {
      const next = prev
        .map((item, idx) => (idx === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0);
      if (next.length !== prev.length && editingCostIdx !== null) {
        if (editingCostIdx === index) setEditingCostIdx(null);
        else if (editingCostIdx > index) setEditingCostIdx(editingCostIdx - 1);
      }
      return next;
    });
  };

  const handleCustomerPick = (id: string) => {
    setSelectedCustomerId(id);
    const found = customers.find((c) => c.id === id);
    if (found) {
      setCustomerName(found.name);
      setCustomerPhone(found.phone ?? '');
    } else {
      setCustomerName('');
      setCustomerPhone('');
    }
  };

  const handleSubmit = () => {
    if (items.length === 0) {
      setError('Add at least one item or custom amount first.');
      return;
    }
    if (balanceDue > 0 && !customerName.trim()) {
      setError('Enter a customer name so you can track who owes this balance.');
      return;
    }
    onSave({
      customerId: selectedCustomerId || undefined,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim() || undefined,
      items,
      discount,
      taxPercent,
      amountPaid,
      paymentMethod,
      note,
      saveCustomer: Boolean(customerName.trim()),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-2xl max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
        {/* Grab handle mobile */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              {initialOrder ? 'Incoming customer order' : 'Record new sale'}
            </h2>
            <p className="text-xs text-gray-500">
              {initialOrder
                ? 'Loaded directly from customer QR / link — review items and save receipt'
                : 'Creates a digital receipt and updates stock automatically'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new sale"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1">
          {/* Mode toggle */}
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => setEntryMode('catalog')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors min-h-[34px] ${
                entryMode === 'catalog' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              From catalog
            </button>
            <button
              type="button"
              onClick={() => setEntryMode('custom')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors min-h-[34px] ${
                entryMode === 'custom' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              Custom amount
            </button>
          </div>

          {/* Item picker */}
          {entryMode === 'catalog' ? (
            activeProducts.length === 0 ? (
              <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-600">
                Your catalog is empty. Use Custom amount above or add items in the Catalog tab.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {activeProducts.map((product) => {
                  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => addCatalogItem(product)}
                      className={`text-left rounded-xl border overflow-hidden transition-colors ${
                        inCart > 0
                          ? 'border-[#0F5132] bg-[#0F5132]/[0.03]'
                          : 'border-gray-200 hover:border-gray-300 bg-white'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-gray-100">
                        <ProductImage src={product.imageUrl} alt={product.name} />
                      </div>
                      <div className="p-2.5">
                        <div className="text-xs font-semibold text-gray-900 truncate">{product.name}</div>
                        <div className="mt-0.5 flex items-center justify-between gap-1 text-xs">
                          <span className="font-mono text-gray-600 tabular-nums">
                            {formatMoney(product.price, cur)}
                          </span>
                          {inCart > 0 && (
                            <span className="font-mono font-semibold text-[#0F5132]">×{inCart}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            <form onSubmit={addCustomItem} className="grid grid-cols-12 gap-2.5 items-end">
              <div className="col-span-12 sm:col-span-6">
                <label className="block text-xs font-medium text-gray-600 mb-1">Item or service</label>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Custom suit, cake, haircut"
                  className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
              <div className="col-span-6 sm:col-span-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">Selling price ({currencySymbol})</label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
              <div className="col-span-6 sm:col-span-3">
                <label className="block text-xs font-medium text-gray-600 mb-1">Qty</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={customQty}
                  onChange={(e) => setCustomQty(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
              <div className="col-span-8 sm:col-span-9">
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Item / making cost ({currencySymbol}, optional)
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={customCost}
                  onChange={(e) => setCustomCost(e.target.value)}
                  placeholder="Purchase, fabric, or material cost per unit"
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
              <div className="col-span-4 sm:col-span-3">
                <button
                  type="submit"
                  className="w-full min-h-[42px] rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-800"
                >
                  Add
                </button>
              </div>
            </form>
          )}

          {/* Selected cart items */}
          {items.length > 0 && (
            <div className="border border-gray-200 rounded-xl divide-y divide-gray-100">
              {items.map((item, idx) => (
                <div key={`${item.productId ?? 'custom'}-${idx}`} className="px-3.5 py-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-gray-900 truncate">{item.name}</div>
                      <div className="text-xs font-mono text-gray-500 tabular-nums flex items-center gap-2 flex-wrap">
                        <span>{formatMoney(item.unitPrice, cur)} each</span>
                        <button
                          type="button"
                          onClick={() => setEditingCostIdx(editingCostIdx === idx ? null : idx)}
                          className={`font-sans text-[11px] font-medium hover:underline ${
                            typeof item.unitCost === 'number' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {typeof item.unitCost === 'number'
                            ? `Cost ${formatMoney(item.unitCost, cur)}`
                            : '+ Add cost'}
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(idx, -1)}
                        aria-label="Decrease quantity"
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50"
                      >
                        {item.quantity === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                      </button>
                      <span className="w-6 text-center text-sm font-mono font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(idx, 1)}
                        aria-label="Increase quantity"
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="w-20 text-right text-sm font-mono font-semibold tabular-nums shrink-0">
                      {formatMoney(item.unitPrice * item.quantity, cur)}
                    </div>
                  </div>

                  {editingCostIdx === idx && (
                    <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-2">
                      <label className="text-[11px] font-medium text-gray-600 whitespace-nowrap">
                        Unit cost ({currencySymbol}):
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={typeof item.unitCost === 'number' ? String(item.unitCost) : ''}
                        onChange={(e) => updateItemCost(idx, e.target.value)}
                        placeholder="0.00"
                        className="w-28 min-h-[32px] px-2 text-xs font-mono tabular-nums bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingCostIdx(null)}
                        className="ms-auto text-xs font-semibold text-[#0F5132] px-2 min-h-[32px]"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Customer */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-gray-700">Customer</h3>
              {balanceDue > 0 && (
                <span className="text-xs text-red-700 font-medium">Required for unpaid balance</span>
              )}
            </div>
            {customers.length > 0 && (
              <select
                value={selectedCustomerId}
                onChange={(e) => handleCustomerPick(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              >
                <option value="">Walk-in or new customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (selectedCustomerId) setSelectedCustomerId('');
                }}
                placeholder="Customer name"
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="WhatsApp / phone (optional)"
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
            </div>
          </div>

          {/* Payment status & adjustments */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-700">Payment</h3>
            <div className="grid grid-cols-3 gap-1 p-1 bg-gray-100 rounded-lg">
              {(
                [
                  { id: 'paid', label: 'Paid full' },
                  { id: 'partial', label: 'Deposit' },
                  { id: 'unpaid', label: 'On credit' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPayMode(opt.id)}
                  className={`min-h-[38px] text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    payMode === opt.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {payMode === 'partial' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Deposit paid ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    max={total}
                    value={depositInput}
                    onChange={(e) => setDepositInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                  />
                </div>
              )}
              {payMode !== 'unpaid' && (
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white"
                  >
                    <option value="cash">Cash</option>
                    <option value="mobile">Mobile money / UPI</option>
                    <option value="transfer">Bank transfer</option>
                    <option value="card">Card</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Discount ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
            </div>

            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note (e.g. pickup time, delivery address)"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Sticky footer total & CTA */}
        <div className="px-5 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="text-xs text-gray-500">
              {balanceDue > 0 ? `Balance due ${formatMoney(balanceDue, cur)}` : 'Total due'}
              {taxAmount > 0 ? ` · incl. ${taxPercent}% tax` : ''}
            </div>
            <div className="text-xl font-mono font-bold text-gray-900 tabular-nums">
              {formatMoney(total, cur)}
            </div>
            {items.length > 0 && (
              <div
                className={`text-[11px] font-medium ${
                  hasAnyCostSet
                    ? estProfit >= 0
                      ? 'text-emerald-700'
                      : 'text-red-700'
                    : 'text-amber-700'
                }`}
              >
                {hasAnyCostSet
                  ? `Profit ${formatMoney(estProfit, cur)}${estMarginPct !== null ? ` (${estMarginPct}%)` : ''}${hasAnyMissingCost ? ' · partial cost' : ''}`
                  : 'No item cost set yet'}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] active:scale-[0.99] transition whitespace-nowrap shrink-0"
          >
            Save &amp; Receipt
          </button>
        </div>
      </div>
    </div>
  );
};
