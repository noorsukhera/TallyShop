import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Globe, HelpCircle, Home, Plus, Settings, ShoppingBag, TrendingUp } from 'lucide-react';
import { BrandLogo } from './components/BrandLogo';
import { CatalogView } from './components/CatalogView';
import { CreditLedgerView } from './components/CreditLedgerView';
import { GuideView } from './components/GuideView';
import { LegalPage } from './components/LegalPage';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingWizard } from './components/OnboardingWizard';
import { ProfitView } from './components/ProfitView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickSaleModal } from './components/QuickSaleModal';
import { ReceiptModal } from './components/ReceiptModal';
import { ReceiveOrderModal } from './components/ReceiveOrderModal';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { payloadToStorefrontProps, StorefrontView } from './components/StorefrontView';
import { TodayView } from './components/TodayView';
import { useShopStore } from './hooks/useShopStore';
import { getLanguageDir, LANGUAGES, t } from './i18n/translations';
import type { AppTab, LanguageCode, SharedCatalogPayload, SharedOrderPayload } from './types';
import { decodeCatalogHash, decodeOrderHash } from './utils/share';

const VALID_TABS: AppTab[] = ['today', 'catalog', 'credit', 'profit', 'guide', 'settings'];

function getInitialTab(): AppTab {
  if (typeof window === 'undefined') return 'today';
  const param = new URLSearchParams(window.location.search).get('tab');
  return VALID_TABS.includes(param as AppTab) ? (param as AppTab) : 'today';
}

function getLegalRoute(): 'privacy' | 'terms' | null {
  if (typeof window === 'undefined') return null;
  const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
  if (p === '/privacy' || p === '/privacy.html') return 'privacy';
  if (p === '/terms' || p === '/terms.html') return 'terms';
  return null;
}

const SIDEBAR_NAV: Array<{
  id: AppTab;
  labelKey: Parameters<typeof t>[1];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'today', labelKey: 'nav_today', icon: Home },
  { id: 'catalog', labelKey: 'nav_catalog', icon: ShoppingBag },
  { id: 'credit', labelKey: 'nav_credit_full', icon: BookOpen },
  { id: 'profit', labelKey: 'nav_profit_full', icon: TrendingUp },
  { id: 'guide', labelKey: 'nav_guide_full', icon: HelpCircle },
  { id: 'settings', labelKey: 'nav_shop_full', icon: Settings },
];

const MOBILE_NAV: Array<{
  id: AppTab;
  labelKey: Parameters<typeof t>[1];
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'today', labelKey: 'nav_today', icon: Home },
  { id: 'catalog', labelKey: 'nav_catalog', icon: ShoppingBag },
  { id: 'credit', labelKey: 'nav_credit', icon: BookOpen },
  { id: 'profit', labelKey: 'nav_profit', icon: TrendingUp },
  { id: 'settings', labelKey: 'nav_shop', icon: Settings },
];

export default function App() {
  const store = useShopStore();
  const [activeTab, setActiveTab] = useState<AppTab>(getInitialTab);
  const [showNewSale, setShowNewSale] = useState<boolean>(() =>
    typeof window !== 'undefined' ? Boolean(decodeOrderHash(window.location.hash)) : false
  );
  const [incomingOrder, setIncomingOrder] = useState<SharedOrderPayload | null>(() =>
    typeof window !== 'undefined' ? decodeOrderHash(window.location.hash) : null
  );
  const [showReceiveOrder, setShowReceiveOrder] = useState(false);
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(null);
  const [creditFocusId, setCreditFocusId] = useState<string | undefined>(undefined);
  const [legalRoute, setLegalRoute] = useState<'privacy' | 'terms' | null>(getLegalRoute);
  const [sharedCatalog, setSharedCatalog] = useState<SharedCatalogPayload | null>(() =>
    typeof window !== 'undefined' ? decodeCatalogHash(window.location.hash) : null
  );
  const [showSplash, setShowSplash] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? !decodeCatalogHash(window.location.hash) &&
        !decodeOrderHash(window.location.hash) &&
        !getLegalRoute()
      : true
  );
  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  const lang = store.state.settings.language ?? 'en';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = getLanguageDir(lang);
  }, [lang]);

  useEffect(() => {
    const onHashChange = () => {
      const cat = decodeCatalogHash(window.location.hash);
      setSharedCatalog(cat);
      const ord = decodeOrderHash(window.location.hash);
      if (ord) {
        setIncomingOrder(ord);
        setShowNewSale(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const selectedSale = useMemo(
    () => store.state.sales.find((s) => s.id === selectedSaleId) ?? null,
    [store.state.sales, selectedSaleId]
  );

  if (legalRoute) {
    return (
      <LegalPage
        mode={legalRoute}
        onBack={() => {
          window.history.pushState({}, '', '/');
          setLegalRoute(null);
        }}
      />
    );
  }

  if (sharedCatalog) {
    const props = payloadToStorefrontProps(sharedCatalog);
    return (
      <div className="min-h-screen bg-[#F5F6F7]">
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <StorefrontView
            {...props}
            onBack={() => {
              window.location.hash = '';
              setSharedCatalog(null);
            }}
            backLabel="Open TallyShop workspace"
          />
        </main>
        <OfflineIndicator language={lang} />
      </div>
    );
  }

  if (!store.state.onboardingDone && !incomingOrder) {
    return (
      <>
        {showSplash && <SplashScreen onDone={handleSplashDone} />}
        <OnboardingWizard
          initialSettings={store.state.settings}
          onChangeLanguage={(nextLang) => store.updateSettings({ language: nextLang })}
          onFinishToTab={(tab, patch) => {
            store.completeOnboarding(patch);
            setActiveTab(tab);
          }}
          onLoadSample={() => {
            store.loadSampleShop();
            setActiveTab('today');
          }}
        />
        <OfflineIndicator language={lang} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F7] text-[#111827] flex flex-col lg:flex-row">
      {showSplash && <SplashScreen onDone={handleSplashDone} />}
      {/* Desktop Sidebar (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:start-0 bg-white border-e border-gray-200 z-30">
        <div className="px-4 h-16 flex items-center border-b border-gray-100">
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="min-w-0 flex items-center hover:opacity-90 transition-opacity"
          >
            <BrandLogo size="md" />
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => setShowNewSale(true)}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            {t(lang, 'new_sale')}
          </button>
        </div>

        <nav aria-label="Main navigation" className="px-3 space-y-1 flex-1 overflow-y-auto">
          {SIDEBAR_NAV.map(({ id, labelKey, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setCreditFocusId(undefined);
                  setActiveTab(id);
                }}
                className={`w-full flex items-center gap-3 px-3 min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F5132]/8 text-[#0F5132]'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{t(lang, labelKey)}</span>
                {id === 'credit' && store.metrics.openAccounts > 0 && (
                  <span className="ms-auto text-xs font-mono text-red-700 tabular-nums">
                    {store.metrics.openAccounts}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-gray-100 space-y-2.5">
          <label className="w-full flex items-center gap-2 px-2.5 min-h-[38px] rounded-lg border border-gray-200 bg-gray-50 text-xs text-gray-700">
            <Globe className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <select
              aria-label={t(lang, 'language')}
              value={lang}
              onChange={(e) => store.updateSettings({ language: e.target.value as LanguageCode })}
              className="flex-1 min-w-0 bg-transparent text-xs font-medium text-gray-800 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </label>
          <PWAInstallButton variant="sidebar" language={lang} />
          <p className="px-2 text-[11px] text-gray-400">{t(lang, 'offline_label')}</p>
        </div>
      </aside>

      {/* Mobile Sticky Header (52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-gray-200 px-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className="min-w-0 flex items-center"
        >
          <BrandLogo size="sm" />
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            aria-label={t(lang, 'nav_guide_full')}
            className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border transition-colors ${
              activeTab === 'guide'
                ? 'border-[#0F5132]/30 bg-[#0F5132]/10 text-[#0F5132]'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowNewSale(true)}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg bg-[#0F5132] text-white text-xs font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            {t(lang, 'new_sale')}
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 lg:ps-60 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pb-24 lg:pb-12">
          {activeTab === 'today' && (
            <TodayView
              settings={store.state.settings}
              sales={store.state.sales}
              customers={store.state.customers}
              metrics={store.metrics}
              customerSummaries={store.customerSummaries}
              hasProducts={store.state.products.length > 0}
              onNewSale={() => {
                setIncomingOrder(null);
                setShowNewSale(true);
              }}
              onReceiveOrder={() => setShowReceiveOrder(true)}
              onSelectSale={(sale) => setSelectedSaleId(sale.id)}
              onOpenCredit={(custId) => {
                setCreditFocusId(custId);
                setActiveTab('credit');
              }}
              onOpenProfit={() => setActiveTab('profit')}
              onOpenCatalog={() => setActiveTab('catalog')}
              onOpenSettings={() => setActiveTab('settings')}
              onOpenGuide={() => setActiveTab('guide')}
            />
          )}

          {activeTab === 'catalog' && (
            <CatalogView
              settings={store.state.settings}
              products={store.state.products}
              showGuideHint={!store.state.guideBannerDismissed}
              onDismissGuideHint={store.dismissGuideBanner}
              onOpenGuide={() => setActiveTab('guide')}
              onSaveProduct={store.upsertProduct}
              onDeleteProduct={store.deleteProduct}
            />
          )}

          {activeTab === 'credit' && (
            <CreditLedgerView
              settings={store.state.settings}
              customers={store.state.customers}
              sales={store.state.sales}
              customerSummaries={store.customerSummaries}
              initialCustomerId={creditFocusId}
              onSaveCustomer={store.upsertCustomer}
              onDeleteCustomer={store.deleteCustomer}
              onRecordPaymentForCustomer={store.recordPaymentForCustomer}
              onSelectSale={(sale) => setSelectedSaleId(sale.id)}
            />
          )}

          {activeTab === 'profit' && (
            <ProfitView
              settings={store.state.settings}
              sales={store.state.sales}
              expenses={store.state.expenses ?? []}
              daily={store.metrics.daily}
              onSaveExpense={store.upsertExpense}
              onDeleteExpense={store.deleteExpense}
              onOpenCatalog={() => setActiveTab('catalog')}
            />
          )}

          {activeTab === 'guide' && (
            <GuideView
              state={store.state}
              onNavigate={(tab) => setActiveTab(tab)}
              onNewSale={() => setShowNewSale(true)}
              onRestartWizard={store.reopenOnboarding}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              state={store.state}
              onUpdateSettings={store.updateSettings}
              onOpenCatalog={() => setActiveTab('catalog')}
              onOpenGuide={() => setActiveTab('guide')}
              onRestartWizard={store.reopenOnboarding}
              onImportJson={store.importStateJson}
              onStartFresh={store.startFreshShop}
              onLoadSample={store.loadSampleShop}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Thumb Tab Bar (64px) — combined sticky 116px <= 15% cap */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-gray-200 grid grid-cols-5 items-center"
      >
        {MOBILE_NAV.map(({ id, labelKey, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setCreditFocusId(undefined);
                setActiveTab(id);
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors px-1 ${
                active ? 'text-[#0F5132]' : 'text-gray-500 hover:text-gray-900'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] font-medium tracking-tight truncate max-w-full">
                {t(lang, labelKey)}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      {showReceiveOrder && (
        <ReceiveOrderModal
          onClose={() => setShowReceiveOrder(false)}
          onOrderDecoded={(order) => {
            setShowReceiveOrder(false);
            setIncomingOrder(order);
            setShowNewSale(true);
          }}
        />
      )}

      {showNewSale && (
        <QuickSaleModal
          settings={store.state.settings}
          products={store.state.products}
          customers={store.state.customers}
          initialOrder={incomingOrder}
          onClose={() => {
            setShowNewSale(false);
            if (incomingOrder) {
              setIncomingOrder(null);
              if (window.location.hash.startsWith('#order=')) {
                window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
              }
            }
          }}
          onSave={(input) => {
            const created = store.recordSale(input);
            setShowNewSale(false);
            setIncomingOrder(null);
            if (window.location.hash.startsWith('#order=')) {
              window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}`);
            }
            setSelectedSaleId(created.id);
          }}
        />
      )}

      {selectedSale && (
        <ReceiptModal
          sale={selectedSale}
          settings={store.state.settings}
          onClose={() => setSelectedSaleId(null)}
          onRecordPayment={store.recordPaymentOnSale}
          onDelete={(id) => {
            store.deleteSale(id, true);
            setSelectedSaleId(null);
          }}
        />
      )}

      <OfflineIndicator language={lang} />
    </div>
  );
}
