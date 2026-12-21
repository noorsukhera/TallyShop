import React, { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Globe, MessageCircle, ShoppingBag, Store } from 'lucide-react';
import { CURRENCIES } from '../data/currencies';
import { LANGUAGES, t } from '../i18n/translations';
import type { AppTab, LanguageCode, ShopSettings } from '../types';
import { BrandLogo } from './BrandLogo';

interface OnboardingWizardProps {
  initialSettings: ShopSettings;
  onFinishToTab: (tab: AppTab, settingsPatch?: Partial<ShopSettings>) => void;
  onLoadSample: () => void;
  onChangeLanguage: (lang: LanguageCode) => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  initialSettings,
  onFinishToTab,
  onLoadSample,
  onChangeLanguage,
}) => {
  const [step, setStep] = useState<'welcome' | 'shop' | 'next'>('welcome');
  const [language, setLanguage] = useState<LanguageCode>(initialSettings.language || 'en');
  const [shopName, setShopName] = useState(
    initialSettings.shopName === 'My Shop' ? '' : initialSettings.shopName
  );
  const [currencyCode, setCurrencyCode] = useState(initialSettings.currencyCode || 'USD');
  const [phone, setPhone] = useState(initialSettings.phone || '');
  const [location, setLocation] = useState(initialSettings.location || '');
  const [paymentInstructions, setPaymentInstructions] = useState(
    initialSettings.paymentInstructions || ''
  );
  const [error, setError] = useState('');

  const handleLanguageSwitch = (next: LanguageCode) => {
    setLanguage(next);
    onChangeLanguage(next);
  };

  const handleSaveShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      setError('Enter your shop or business name to continue.');
      return;
    }
    setError('');
    setStep('next');
  };

  const pendingPatch: Partial<ShopSettings> = {
    shopName: shopName.trim() || 'My Shop',
    currencyCode,
    language,
    phone: phone.trim(),
    location: location.trim(),
    paymentInstructions: paymentInstructions.trim(),
  };

  return (
    <div className="min-h-screen bg-[#F5F6F7] flex flex-col justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl mx-auto">
        <div className="mb-6 flex items-center justify-between gap-4">
          <BrandLogo size="md" />
          <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 bg-white border border-gray-200 rounded-lg px-2.5 min-h-[36px]">
            <Globe className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <select
              aria-label={t(language, 'language')}
              value={language}
              onChange={(e) => handleLanguageSwitch(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-medium text-gray-800 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Step progress line */}
        <div className="mb-6 grid grid-cols-3 gap-2">
          <div className="h-1 rounded-full bg-[#0F5132]" />
          <div className={`h-1 rounded-full ${step === 'shop' || step === 'next' ? 'bg-[#0F5132]' : 'bg-gray-200'}`} />
          <div className={`h-1 rounded-full ${step === 'next' ? 'bg-[#0F5132]' : 'bg-gray-200'}`} />
        </div>

        {step === 'welcome' && (
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 text-balance">
                {t(language, 'ob_title')}
              </h1>
              <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                {t(language, 'ob_desc')}
              </p>
            </div>

            <ol className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
              <li className="p-4 flex items-start gap-3.5 bg-white">
                <span className="w-7 h-7 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-gray-900">1. First page: {t(language, 'nav_shop_full')}</div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {t(language, 'shop_name')} · {t(language, 'currency_label')} · {t(language, 'language')}
                  </p>
                </div>
              </li>
              <li className="p-4 flex items-start gap-3.5 bg-white">
                <span className="w-7 h-7 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-gray-900">2. Next page: {t(language, 'catalog_title')}</div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {t(language, 'add_item')} · {t(language, 'suggest_images')}
                  </p>
                </div>
              </li>
              <li className="p-4 flex items-start gap-3.5 bg-white">
                <span className="w-7 h-7 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-gray-900">3. {t(language, 'nav_today')} &amp; {t(language, 'new_sale')}</div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {t(language, 'send_whatsapp')} · {t(language, 'profit_title')}
                  </p>
                </div>
              </li>
              <li className="p-4 flex items-start gap-3.5 bg-white">
                <span className="w-7 h-7 rounded-lg bg-[#0F5132]/10 text-[#0F5132] flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-gray-900">4. {t(language, 'nav_credit_full')}</div>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {t(language, 'polite_reminder')}
                  </p>
                </div>
              </li>
            </ol>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep('shop')}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] transition-colors"
              >
                {t(language, 'ob_cta_start')}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 transition-colors whitespace-nowrap"
              >
                {t(language, 'ob_cta_sample')}
              </button>
            </div>
          </div>
        )}

        {step === 'shop' && (
          <form onSubmit={handleSaveShop} className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">{t(language, 'ob_step1_title')}</h1>
              <p className="mt-1 text-sm text-gray-600">
                These appear on every receipt, payment reminder, and shared catalog link. You can edit them anytime in {t(language, 'nav_shop_full')}.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t(language, 'shop_name')} <span className="text-red-700">*</span>
                </label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => {
                    setShopName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Ali Tailoring, Maria Cakes, Corner Repair"
                  autoFocus
                  className="w-full min-h-[44px] px-3.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t(language, 'currency_label')}</label>
                <select
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  className="w-full min-h-[44px] px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} ({c.symbol}) — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">{t(language, 'phone_label')}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 555 000 0000"
                  className="w-full min-h-[44px] px-3.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">{t(language, 'location_label')}</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Main Market Stall 4 · Pickup & Delivery"
                  className="w-full min-h-[44px] px-3.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  {t(language, 'payment_instructions')}
                </label>
                <input
                  type="text"
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="e.g. Cash, UPI handle, Mobile Money, Bank account, or PayPal"
                  className="w-full min-h-[44px] px-3.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-red-700">{error}</p>}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep('welcome')}
                className="min-h-[44px] px-4 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {t(language, 'back')}
              </button>
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
              >
                {t(language, 'ob_save_next')}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </form>
        )}

        {step === 'next' && (
          <div className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-6 h-6 text-[#0F5132] shrink-0 mt-0.5" />
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                  {pendingPatch.shopName}
                </h1>
                <p className="mt-1 text-sm text-gray-600">
                  Here is which page to open right after shop details so your first receipt takes seconds:
                </p>
              </div>
            </div>

            <div className="space-y-3 border border-gray-200 rounded-xl p-4 bg-gray-50/70">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#0F5132]">{t(language, 'catalog_title')}</div>
                  <p className="mt-0.5 text-sm text-gray-800">
                    {t(language, 'add_item')} · <strong>{t(language, 'suggest_images')}</strong>
                  </p>
                </div>
              </div>
              <div className="pt-2 border-t border-gray-200 text-xs text-gray-600 space-y-1">
                <p><strong>{t(language, 'catalog_title')} →</strong> {t(language, 'new_sale')} · {t(language, 'send_whatsapp')}</p>
                <p><strong>{t(language, 'nav_today')} →</strong> {t(language, 'today_sales')} · {t(language, 'net_profit_today')}</p>
                <p><strong>{t(language, 'nav_credit_full')} →</strong> {t(language, 'polite_reminder')}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => onFinishToTab('catalog', pendingPatch)}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[46px] px-5 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]"
              >
                {t(language, 'ob_open_catalog')}
                <ArrowRight className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => onFinishToTab('today', pendingPatch)}
                className="inline-flex items-center justify-center min-h-[46px] px-5 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-800 hover:bg-gray-50 whitespace-nowrap"
              >
                {t(language, 'ob_go_today')}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onFinishToTab('guide', pendingPatch)}
              className="w-full text-center text-xs font-medium text-[#0F5132] hover:underline min-h-[36px]"
            >
              {t(language, 'full_guide')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
