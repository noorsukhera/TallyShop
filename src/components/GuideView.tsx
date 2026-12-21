import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ChevronDown, Circle, RotateCcw } from 'lucide-react';
import type { AppState, AppTab } from '../types';

interface GuideViewProps {
  state: AppState;
  onNavigate: (tab: AppTab) => void;
  onNewSale: () => void;
  onRestartWizard: () => void;
}

interface GuideStep {
  id: string;
  title: string;
  where: string;
  summary: string;
  steps: string[];
  actionLabel: string;
  onAction: () => void;
}

export const GuideView: React.FC<GuideViewProps> = ({
  state,
  onNavigate,
  onNewSale,
  onRestartWizard,
}) => {
  const [openId, setOpenId] = useState<string>('shop-details');

  const hasShop = Boolean(state.shopConfigured) || (state.settings.shopName.trim() !== '' && state.settings.shopName !== 'My Shop');
  const hasProduct = state.products.length > 0;
  const hasSale = state.sales.length > 0;
  const hasCustomer = state.customers.length > 0;

  const checklist = [
    {
      done: hasShop,
      title: 'Step 1 · Add shop details',
      detail: 'Open Shop Settings to enter your shop name, currency, phone, and payment method.',
      cta: 'Open Shop Settings',
      action: () => onNavigate('settings'),
    },
    {
      done: hasProduct,
      title: 'Step 2 · Add your first item in Catalog',
      detail: 'Right after shop details, add a product or service. Tap Suggest images online to find a matching photo.',
      cta: 'Open Catalog',
      action: () => onNavigate('catalog'),
    },
    {
      done: hasSale,
      title: 'Step 3 · Record your first sale & receipt',
      detail: 'Tap New Sale, pick items or enter a custom amount, choose Paid / Deposit / Credit, and share the receipt.',
      cta: 'Record New Sale',
      action: onNewSale,
    },
    {
      done: hasCustomer,
      title: 'Step 4 · Track repeat buyers & credit',
      detail: 'Any customer with an unpaid balance appears automatically in Credit Ledger with one-tap payment reminders.',
      cta: 'Open Credit Ledger',
      action: () => onNavigate('credit'),
    },
  ];

  const completedCount = checklist.filter((item) => item.done).length;

  const guideSections: GuideStep[] = [
    {
      id: 'shop-details',
      title: '1. First page to open: Shop details',
      where: 'Shop Settings',
      summary: 'Start here on a brand-new install so every receipt and shared link carries your real business identity.',
      steps: [
        'Enter your shop name, owner name, and WhatsApp or phone number.',
        'Choose your local currency from 21 global options.',
        'Add payment instructions (cash, bank transfer, UPI, mobile money, or PayPal) so customers know how to pay unpaid balances.',
        'Optionally set a default tax percentage and receipt footer note.',
        'Tap "Save & open Catalog" to move straight to Step 2.',
      ],
      actionLabel: 'Go to Shop Settings',
      onAction: () => onNavigate('settings'),
    },
    {
      id: 'catalog-images',
      title: '2. Next page after shop details: Catalog & online photos',
      where: 'Catalog',
      summary: 'Build your product or service menu so recording sales and sharing order links take seconds.',
      steps: [
        'Tap "Add item" inside the Catalog page.',
        'Type the product name (for example: "Chocolate Cake", "Cold Brew", or "Cotton Shirt").',
        'Tap "Suggest images" next to the product name to search real product photos online and click any photo to use it.',
        'You can also upload your own photo from your phone or camera anytime (works offline).',
        'Set the price, optional unit (box, loaf, hour), category, and optional stock count, then save.',
      ],
      actionLabel: 'Go to Catalog',
      onAction: () => onNavigate('catalog'),
    },
    {
      id: 'quick-sale',
      title: '3. Record a sale & share a digital receipt',
      where: 'New Sale / Today',
      summary: 'Use this every time a customer buys from you—in person or through chat.',
      steps: [
        'Tap "New Sale" from the top bar (mobile) or sidebar (desktop).',
        'Tap items from your catalog, or switch to "Custom amount" for one-off orders.',
        'Select Paid full, Deposit (enter partial amount paid), or On credit (full balance owed).',
        'Add a customer name if the order has any unpaid balance so TallyShop tracks who owes you.',
        'Tap "Save & Receipt" — send it directly on WhatsApp, copy text, save a PNG image, or print/PDF.',
      ],
      actionLabel: 'Open New Sale',
      onAction: onNewSale,
    },
    {
      id: 'share-storefront',
      title: '4. Share your pocket storefront link or QR code',
      where: 'Catalog → Share link',
      summary: 'Let customers browse your menu and send pre-filled WhatsApp orders without logging in.',
      steps: [
        'Open Catalog and tap "Preview" to check how your menu looks to buyers.',
        'Tap "Share link" to generate a scannable QR code and a shareable catalog URL.',
        'Print the QR code for your counter or paste the link in your WhatsApp/Instagram bio.',
        'Customers tap items, enter their name and note, and send you a totaled order message.',
      ],
      actionLabel: 'Open Catalog',
      onAction: () => onNavigate('catalog'),
    },
    {
      id: 'credit-ledger',
      title: '5. Track unpaid balances & send polite reminders',
      where: 'Credit Ledger',
      summary: 'Never forget who owes you money or chase payments awkwardly.',
      steps: [
        'Open Credit Ledger and keep the filter on "Owes money" to see open customer balances.',
        'Tap a customer to inspect their order history and total spent.',
        'When they pay back part or all of the balance, tap "Record payment received" — TallyShop settles their oldest unpaid receipts first.',
        'Tap "Send on WhatsApp" or "Copy message" on the editable polite reminder box to follow up cleanly.',
      ],
      actionLabel: 'Go to Credit Ledger',
      onAction: () => onNavigate('credit'),
    },
    {
      id: 'offline-backup',
      title: '6. Install to home screen & back up your data',
      where: 'Shop Settings',
      summary: 'TallyShop works offline and saves everything on your device.',
      steps: [
        'Tap "Install App" (Android/Chrome/Edge) or follow the Safari "Add to Home Screen" guide (iPhone/iPad).',
        'Weekly, open Shop Settings and tap "Save backup" to download a .json copy of your whole shop.',
        'Use "Export CSV" anytime to open your sales ledger in Excel or Google Sheets.',
        'When switching phones, tap "Restore backup" and pick your saved .json file.',
      ],
      actionLabel: 'Open Backup Settings',
      onAction: () => onNavigate('settings'),
    },
  ];

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-gray-500">
            {completedCount} of {checklist.length} setup steps completed
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
            How to use TallyShop
          </h1>
        </div>
        <button
          type="button"
          onClick={onRestartWizard}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          Restart setup wizard
        </button>
      </div>

      {/* Live recommended order checklist */}
      <section className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">Recommended page order</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Start at Shop Settings, move straight to Catalog, then run daily orders from Today and Credit Ledger.
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {checklist.map((item) => (
            <div
              key={item.title}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                {item.done ? (
                  <CheckCircle2 className="w-5 h-5 text-[#0F5132] shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-5 h-5 text-gray-300 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className={`text-sm font-semibold ${item.done ? 'text-gray-900' : 'text-gray-900'}`}>
                    {item.title}
                    {item.done && <span className="ml-2 text-xs font-medium text-emerald-700">Done</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-gray-600">{item.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={item.action}
                className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-800 hover:bg-gray-50 whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                {item.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Expandable step-by-step instructions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-gray-900">Step-by-step instructions</h2>
        <div className="bg-white border border-gray-200 rounded-2xl divide-y divide-gray-200 overflow-hidden">
          {guideSections.map((section) => {
            const expanded = openId === section.id;
            return (
              <div key={section.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(expanded ? '' : section.id)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-gray-50 transition-colors min-h-[60px]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-gray-900">{section.title}</div>
                    <div className="mt-0.5 text-xs text-gray-500 truncate">
                      {section.where} · {section.summary}
                    </div>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-500 shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <div className="px-5 pb-5 pt-1 space-y-4">
                    <ol className="space-y-2 text-sm text-gray-700 list-decimal list-inside">
                      {section.steps.map((s, idx) => (
                        <li key={idx} className="leading-relaxed">
                          {s}
                        </li>
                      ))}
                    </ol>
                    <button
                      type="button"
                      onClick={section.onAction}
                      className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25]"
                    >
                      {section.actionLabel}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
