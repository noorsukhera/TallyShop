import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Eye, ImagePlus, Loader2, Pencil, Plus, QrCode, Search, Trash2, Upload, X } from 'lucide-react';
import { formatMoney, getCurrency } from '../data/currencies';
import { t } from '../i18n/translations';
import type { LanguageCode, Product, ShopSettings } from '../types';
import { compressImageFile, copyToClipboard, encodeCatalogHash } from '../utils/share';
import { suggestProductImages, type SuggestedImage } from '../utils/imageSearch';
import { ProductImage } from './ProductImage';
import { StorefrontView } from './StorefrontView';

interface CatalogViewProps {
  settings: ShopSettings;
  products: Product[];
  showGuideHint?: boolean;
  onDismissGuideHint?: () => void;
  onOpenGuide?: () => void;
  onSaveProduct: (product: Omit<Product, 'id' | 'createdAt'> & { id?: string }) => void;
  onDeleteProduct: (id: string) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  settings,
  products,
  showGuideHint = false,
  onDismissGuideHint,
  onOpenGuide,
  onSaveProduct,
  onDeleteProduct,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [previewMode, setPreviewMode] = useState(false);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [showShare, setShowShare] = useState(false);
  const lang = settings.language;

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.category || 'General');
    return ['All', ...Array.from(set)];
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== 'All' && (p.category || 'General') !== category) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.category ?? '').toLowerCase().includes(q) ||
        (p.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [products, category, search]);

  if (previewMode) {
    return (
      <StorefrontView
        shopName={settings.shopName || 'My Shop'}
        location={settings.location}
        phone={settings.phone}
        currencyCode={settings.currencyCode}
        paymentInstructions={settings.paymentInstructions}
        items={products.filter((p) => p.active)}
        onBack={() => setPreviewMode(false)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {products.filter((p) => p.active).length} active items · Ready to share as a pocket catalog
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            {t(lang, 'catalog_title')}
          </h1>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setPreviewMode(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            <Eye className="w-4 h-4 shrink-0" />
            {t(lang, 'preview')}
          </button>
          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm font-medium hover:bg-gray-50 whitespace-nowrap shrink-0"
          >
            <QrCode className="w-4 h-4 shrink-0" />
            {t(lang, 'share_link')}
          </button>
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {t(lang, 'add_item')}
          </button>
        </div>
      </div>

      {showGuideHint && products.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0F5132]">Step 2 of 4 · Add your first item</div>
            <p className="mt-0.5 text-sm text-gray-700">
              Tap <strong>Add item</strong>, type the product name, then tap <strong>Suggest images</strong> to pick a real photo online.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenGuide && (
              <button
                type="button"
                onClick={onOpenGuide}
                className="min-h-[38px] px-3 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 whitespace-nowrap"
              >
                Full guide
              </button>
            )}
            {onDismissGuideHint && (
              <button
                type="button"
                onClick={onDismissGuideHint}
                className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-gray-500 hover:text-gray-800 whitespace-nowrap"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'search_items')}
            className="w-full min-h-[42px] ps-9 pe-3 text-sm bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-gray-200/70 rounded-lg overflow-x-auto self-start sm:self-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 min-h-[34px] transition-colors ${
                category === cat ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {cat === 'All' ? t(lang, 'all') : cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-gray-900">
            {products.length === 0 ? 'Add your first product or service' : 'No matching items'}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {products.length === 0
              ? 'Items you add appear in Quick Sale and your shareable customer catalog link.'
              : 'Try another search term or category.'}
          </p>
          {products.length === 0 && (
            <button
              type="button"
              onClick={() => setEditing('new')}
              className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25]"
            >
              <Plus className="w-4 h-4" />
              Add first item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((product) => (
            <article
              key={product.id}
              className="bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-gray-100 overflow-hidden">
                <ProductImage src={product.imageUrl} alt={product.name} />
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs text-gray-500">
                  <span>
                    {product.category || 'General'}
                    {product.unit ? ` · ${product.unit}` : ''}
                  </span>
                  <span
                    className={
                      product.stock === null
                        ? 'text-gray-400'
                        : product.stock <= 3
                        ? 'text-amber-700 font-medium'
                        : 'text-gray-500'
                    }
                  >
                    {product.stock === null ? t(lang, 'unlimited') : `${product.stock} ${t(lang, 'in_stock')}`}
                  </span>
                </div>
                <h2 className="mt-1 text-base font-semibold text-gray-900">{product.name}</h2>
                {product.description && (
                  <p className="mt-1 text-xs text-gray-600 line-clamp-2">{product.description}</p>
                )}
                <div className="mt-auto pt-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-base font-mono font-bold text-gray-900 tabular-nums">
                      {formatMoney(product.price, settings.currencyCode)}
                    </span>
                    {typeof product.costPrice === 'number' && product.costPrice >= 0 ? (
                      <span
                        className={`block text-[11px] font-mono tabular-nums truncate ${
                          product.price >= product.costPrice ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        Cost {formatMoney(product.costPrice, settings.currencyCode)}
                        {product.price > 0
                          ? ` · ${Math.round(((product.price - product.costPrice) / product.price) * 100)}%`
                          : ''}
                      </span>
                    ) : (
                      <span className="block text-[11px] text-amber-700/80">No cost set</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditing(product)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {t(lang, 'edit')}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && (
        <ProductEditorModal
          currencyCode={settings.currencyCode}
          language={lang}
          initial={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
          onSave={(data) => {
            onSaveProduct(data);
            setEditing(null);
          }}
          onDelete={(id) => {
            onDeleteProduct(id);
            setEditing(null);
          }}
        />
      )}

      {showShare && (
        <ShareCatalogModal
          settings={settings}
          products={products}
          onClose={() => setShowShare(false)}
          onPreview={() => {
            setShowShare(false);
            setPreviewMode(true);
          }}
        />
      )}
    </div>
  );
};

interface ProductEditorModalProps {
  currencyCode: string;
  language?: LanguageCode;
  initial?: Product;
  onClose: () => void;
  onSave: (data: Omit<Product, 'id' | 'createdAt'> & { id?: string }) => void;
  onDelete: (id: string) => void;
}

const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  currencyCode,
  language,
  initial,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState(initial?.name ?? '');
  const [price, setPrice] = useState(initial ? String(initial.price) : '');
  const [costPrice, setCostPrice] = useState(
    initial && typeof initial.costPrice === 'number' ? String(initial.costPrice) : ''
  );
  const [category, setCategory] = useState(initial?.category ?? 'General');
  const [unit, setUnit] = useState(initial?.unit ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [trackStock, setTrackStock] = useState(initial ? initial.stock !== null : true);
  const [stock, setStock] = useState(initial && initial.stock !== null ? String(initial.stock) : '10');
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl ?? '');
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [suggestions, setSuggestions] = useState<SuggestedImage[]>([]);
  const [failedSuggestionIds, setFailedSuggestionIds] = useState<Record<string, boolean>>({});
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestError, setSuggestError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const symbol = getCurrency(currencyCode).symbol;

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setImageUrl(compressed);
    } catch {
      setError('Could not load that image. Please choose another photo.');
    }
  };

  const handleSuggestImages = async () => {
    const q = name.trim();
    if (q.length < 2) {
      setSuggestError('Type a product name first (at least 2 letters).');
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSuggestError('You are offline. Connect to the internet to suggest photos, or upload one from your device.');
      return;
    }
    setSuggestLoading(true);
    setSuggestError('');
    setHasSearched(true);
    setFailedSuggestionIds({});
    try {
      const list = await suggestProductImages(q, category);
      setSuggestions(list);
      if (list.length === 0) {
        setSuggestError('No matching photos found. Try a simpler product name or upload your own photo.');
      }
    } catch {
      setSuggestions([]);
      setSuggestError('Could not reach online image search right now. Check your internet connection or upload a photo from your device.');
    } finally {
      setSuggestLoading(false);
    }
  };

  const visibleSuggestions = suggestions.filter((s) => !failedSuggestionIds[s.id]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!name.trim()) {
      setError('Enter an item name.');
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError('Enter a valid price greater than 0.');
      return;
    }
    const numericCost = costPrice.trim() === '' ? undefined : Number(costPrice);
    if (numericCost !== undefined && (!Number.isFinite(numericCost) || numericCost < 0)) {
      setError('Enter a valid item cost (0 or higher), or leave it blank.');
      return;
    }
    onSave({
      id: initial?.id,
      name: name.trim(),
      price: numericPrice,
      costPrice: numericCost,
      category: category.trim() || 'General',
      unit: unit.trim() || undefined,
      description: description.trim() || undefined,
      stock: trackStock ? Math.max(0, Math.round(Number(stock) || 0)) : null,
      imageUrl: imageUrl || undefined,
      active: true,
    });
  };

  const parsedPrice = Number(price);
  const hasCostInput = costPrice.trim() !== '' && Number.isFinite(Number(costPrice)) && Number(costPrice) >= 0;
  const parsedCost = hasCostInput ? Number(costPrice) : 0;
  const previewProfit = Number.isFinite(parsedPrice) && parsedPrice > 0 && hasCostInput ? parsedPrice - parsedCost : null;
  const previewMargin = previewProfit !== null && parsedPrice > 0 ? Math.round((previewProfit / parsedPrice) * 100) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-lg max-h-[92vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden"
      >
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">
            {initial ? 'Edit item' : 'Add catalog item'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Product or service name</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (suggestError) setSuggestError('');
                }}
                placeholder="e.g. Iced Latte, Cotton Shirt, Chocolate Cake"
                className="flex-1 min-w-0 min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
              <button
                type="button"
                onClick={handleSuggestImages}
                disabled={suggestLoading}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-lg bg-[#0F5132]/10 text-[#0F5132] hover:bg-[#0F5132]/15 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {suggestLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <ImagePlus className="w-4 h-4 shrink-0" />
                )}
                {suggestLoading ? t(language, 'searching') : t(language, 'suggest_images')}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-24 h-[72px] rounded-lg overflow-hidden border border-gray-200 bg-gray-100 shrink-0">
              <ProductImage src={imageUrl} alt={name || 'Item photo'} />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <label className="inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5" />
                  {t(language, 'upload_photo')}
                  <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="min-h-[38px] px-2.5 text-xs text-gray-500 hover:text-gray-800"
                  >
                    {t(language, 'clear')}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-500">
                Upload from your device or tap Suggest images above to pick a free online photo.
              </p>
            </div>
          </div>

          {/* Online image suggestions */}
          {(suggestLoading || visibleSuggestions.length > 0 || suggestError || hasSearched) && (
            <div className="space-y-2">
              {suggestLoading && (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="aspect-[4/3] rounded-lg bg-gray-100 animate-pulse" />
                  ))}
                </div>
              )}

              {!suggestLoading && visibleSuggestions.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-gray-600">
                    Tap a photo to select · Online suggestions for “{name.trim()}”
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {visibleSuggestions.map((img) => {
                      const selected = imageUrl === img.thumbUrl;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setImageUrl(img.thumbUrl)}
                          title={`${img.title} — ${img.credit} (${img.license})`}
                          className={`group relative aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors bg-gray-100 ${
                            selected ? 'border-[#0F5132]' : 'border-transparent hover:border-gray-300'
                          }`}
                        >
                          <img
                            src={img.thumbUrl}
                            alt={img.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedSuggestionIds((prev) => ({ ...prev, [img.id]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                          {selected && (
                            <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#0F5132] text-white flex items-center justify-center shadow-sm">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-gray-400">
                    Photos from Wikimedia Commons. Tap a photo again anytime to switch.
                  </p>
                </div>
              )}

              {!suggestLoading && suggestError && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  {suggestError}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Selling price ({symbol})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Item cost ({symbol})
                </label>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  placeholder="Purchase / making cost"
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
            </div>
            {previewProfit !== null && previewMargin !== null ? (
              <p
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border ${
                  previewProfit >= 0
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                Profit per unit:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {formatMoney(previewProfit, currencyCode)}
                </span>{' '}
                · Margin:{' '}
                <span className="font-mono font-semibold tabular-nums">{previewMargin}%</span>
              </p>
            ) : (
              <p className="text-[11px] text-gray-500">
                Add purchase, material, or making cost so Profit shows your real margin instead of 100%.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Unit (optional)</label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. box, kg, suit, hr"
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="General"
                className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 items-end">
            <div>
              <label className="flex items-center gap-2 text-xs text-gray-600 mb-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={trackStock}
                  onChange={(e) => setTrackStock(e.target.checked)}
                  className="rounded border-gray-300 text-[#0F5132]"
                />
                Track stock count
              </label>
              {trackStock && (
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Short description (optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Shown on your shareable customer catalog"
              className="w-full p-3 text-sm border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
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
                  Delete item
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-700 flex-1">Remove this item?</span>
                  <button
                    type="button"
                    onClick={() => onDelete(initial.id)}
                    className="px-3 min-h-[34px] rounded-md bg-red-700 text-white text-xs font-medium"
                  >
                    {t(language, 'delete')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 min-h-[34px] rounded-md border border-gray-200 text-xs text-gray-700"
                  >
                    {t(language, 'cancel')}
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
            {t(language, 'cancel')}
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[44px] rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
          >
            {t(language, 'save')}
          </button>
        </div>
      </form>
    </div>
  );
};

interface ShareCatalogModalProps {
  settings: ShopSettings;
  products: Product[];
  onClose: () => void;
  onPreview: () => void;
}

const ShareCatalogModal: React.FC<ShareCatalogModalProps> = ({
  settings,
  products,
  onClose,
  onPreview,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
    return `${base}${encodeCatalogHash(settings, products)}`;
  }, [settings, products]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(shareUrl, { width: 220, margin: 1, color: { dark: '#0F5132', light: '#FFFFFF' } })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [shareUrl]);

  const handleCopy = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Share pocket catalog</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-gray-600">
            This link carries your shop menu right inside the URL — no server or login needed. Buyers tap items and send you a ready-to-confirm WhatsApp order.
          </p>

          {qrDataUrl && (
            <div className="flex flex-col items-center py-3 bg-gray-50 border border-gray-200 rounded-xl">
              <img src={qrDataUrl} alt="Scannable catalog QR code" className="w-44 h-44 rounded-lg bg-white p-1" />
              <span className="mt-2 text-xs text-gray-500">Show on your counter or print on flyers</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 min-h-[42px] px-3 text-xs font-mono text-gray-700 bg-gray-50 border border-gray-200 rounded-lg truncate"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Copied' : 'Copy'}
            </button>
          </div>

          <button
            type="button"
            onClick={onPreview}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] rounded-xl border border-gray-200 text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            <Eye className="w-4 h-4" />
            Preview customer view
          </button>
        </div>
      </div>
    </div>
  );
};
