import React, { useRef, useState } from 'react';
import { ArrowRight, Check, Download, FileSpreadsheet, HelpCircle, RotateCcw, Upload } from 'lucide-react';
import { CURRENCIES } from '../data/currencies';
import { LANGUAGES, t } from '../i18n/translations';
import type { AppState, LanguageCode, ShopSettings } from '../types';
import { exportSalesCSV } from '../utils/share';
import { BrandLogo } from './BrandLogo';
import { APP_VERSION, LegalModal, type LegalTab } from './LegalModal';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  state: AppState;
  onUpdateSettings: (patch: Partial<ShopSettings>) => void;
  onOpenCatalog: () => void;
  onOpenGuide: () => void;
  onRestartWizard: () => void;
  onImportJson: (raw: string) => boolean;
  onStartFresh: () => void;
  onLoadSample: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateSettings,
  onOpenCatalog,
  onOpenGuide,
  onRestartWizard,
  onImportJson,
  onStartFresh,
  onLoadSample,
}) => {
  const { settings } = state;
  const lang = settings.language;
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState('');
  const [confirmReset, setConfirmReset] = useState<'fresh' | 'sample' | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab | null>(null);

  const storageKb = Math.max(
    1,
    Math.round((JSON.stringify(state).length * 2) / 1024)
  );

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(''), 2400);
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(settings.shopName || 'tallyshop').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-backup.json`;
    link.click();
    URL.revokeObjectURL(url);
    flashNotice('Backup file downloaded.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportJson(text);
    flashNotice(ok ? 'Backup restored successfully.' : 'That file is not a valid TallyShop backup.');
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs font-medium text-gray-500">{t(lang, 'settings_subtitle')}</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          {t(lang, 'settings_title')}
        </h1>
      </div>

      {notice && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          <Check className="w-4 h-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* Shop profile */}
      <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-gray-900">{t(lang, 'business_profile')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'shop_name')}</label>
            <input
              type="text"
              value={settings.shopName}
              onChange={(e) => onUpdateSettings({ shopName: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'owner_name')}</label>
            <input
              type="text"
              value={settings.ownerName}
              onChange={(e) => onUpdateSettings({ ownerName: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'phone_label')}</label>
            <input
              type="tel"
              value={settings.phone}
              onChange={(e) => onUpdateSettings({ phone: e.target.value })}
              placeholder="+1 555 204 8819"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'location_label')}</label>
            <input
              type="text"
              value={settings.location}
              onChange={(e) => onUpdateSettings({ location: e.target.value })}
              placeholder="City or market stall"
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'language')}</label>
            <select
              value={settings.language || 'en'}
              onChange={(e) => onUpdateSettings({ language: e.target.value as LanguageCode })}
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.englishName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'currency_label')}</label>
            <select
              value={settings.currencyCode}
              onChange={(e) => onUpdateSettings({ currencyCode: e.target.value })}
              className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol}) — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'default_tax')}</label>
            <input
              type="number"
              min="0"
              max="50"
              step="0.5"
              value={settings.defaultTaxPercent}
              onChange={(e) => onUpdateSettings({ defaultTaxPercent: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full min-h-[42px] px-3 text-sm font-mono tabular-nums border border-gray-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            {t(lang, 'payment_instructions')}
          </label>
          <input
            type="text"
            value={settings.paymentInstructions}
            onChange={(e) => onUpdateSettings({ paymentInstructions: e.target.value })}
            placeholder="e.g. Cash, UPI handle, Mobile Money, Bank account, or PayPal"
            className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F5132]/25 focus:border-[#0F5132]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">{t(lang, 'receipt_footer')}</label>
          <input
            type="text"
            value={settings.receiptFooter}
            onChange={(e) => onUpdateSettings({ receiptFooter: e.target.value })}
            className="w-full min-h-[42px] px-3 text-sm border border-gray-200 rounded-lg"
          />
        </div>

        <label className="flex items-center gap-2.5 text-sm text-gray-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={settings.showAttribution}
            onChange={(e) => onUpdateSettings({ showAttribution: e.target.checked })}
            className="rounded border-gray-300 text-[#0F5132]"
          />
          {t(lang, 'show_attribution')}
        </label>

        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            Changes save automatically. Next page after shop details: <strong>{t(lang, 'catalog_title')}</strong>.
          </p>
          <button
            type="button"
            onClick={onOpenCatalog}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25] whitespace-nowrap shrink-0"
          >
            {t(lang, 'continue_catalog')}
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </section>

      {/* Help & Setup Guide */}
      <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{t(lang, 'nav_guide_full')}</h2>
          <p className="text-xs text-gray-500">
            Review which page to open first, how to suggest product images online, and daily workflows.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-900 hover:bg-gray-50 whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4" />
            {t(lang, 'open_guide')}
          </button>
          <button
            type="button"
            onClick={onRestartWizard}
            className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-xl border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 whitespace-nowrap"
          >
            {t(lang, 'setup_wizard')}
          </button>
        </div>
      </section>

      {/* Install & Offline Data */}
      <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">{t(lang, 'install_backup')}</h2>
            <p className="text-xs text-gray-500">
              Export your ledger anytime or move your shop to another phone.
            </p>
          </div>
          <PWAInstallButton variant="panel" language={lang} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => exportSalesCSV(state.sales, settings)}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            {t(lang, 'export_csv')}
          </button>
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50"
          >
            <Download className="w-4 h-4 shrink-0" />
            {t(lang, 'save_backup')}
          </button>
          <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-900 hover:bg-gray-50 cursor-pointer">
            <Upload className="w-4 h-4 shrink-0" />
            {t(lang, 'restore_backup')}
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
          </label>
        </div>

        <div className="pt-3 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center gap-2.5">
          {confirmReset === null ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmReset('fresh')}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:border-red-300 hover:text-red-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t(lang, 'start_fresh')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset('sample')}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                {t(lang, 'reload_sample')}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 flex-wrap w-full">
              <span className="text-xs text-red-700 flex-1">
                {confirmReset === 'fresh'
                  ? 'Clear all products, customers, and sales on this device?'
                  : 'Replace current records with the Mira Bakehouse sample shop?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (confirmReset === 'fresh') onStartFresh();
                  else onLoadSample();
                  setConfirmReset(null);
                  flashNotice(confirmReset === 'fresh' ? 'Ready for your own shop.' : 'Sample shop loaded.');
                }}
                className="px-3.5 min-h-[36px] rounded-lg bg-red-700 text-white text-xs font-semibold"
              >
                {t(lang, 'confirm')}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(null)}
                className="px-3.5 min-h-[36px] rounded-lg border border-gray-200 text-xs text-gray-700"
              >
                {t(lang, 'cancel')}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About, Privacy & Terms */}
      <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo
            size="sm"
            subtitle={`v${APP_VERSION} · ${storageKb} KB stored locally`}
          />
        </div>
        <div className="flex items-center gap-4 text-xs font-medium text-gray-600 flex-wrap">
          <button
            type="button"
            onClick={() => setLegalTab('about')}
            className="hover:text-[#0F5132] transition-colors min-h-[36px]"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => setLegalTab('privacy')}
            className="hover:text-[#0F5132] transition-colors min-h-[36px]"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => setLegalTab('terms')}
            className="hover:text-[#0F5132] transition-colors min-h-[36px]"
          >
            Terms of Use
          </button>
        </div>
      </section>

      {legalTab && (
        <LegalModal
          tab={legalTab}
          onChangeTab={setLegalTab}
          onClose={() => setLegalTab(null)}
        />
      )}
    </div>
  );
};
