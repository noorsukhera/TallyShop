import React from 'react';
import { X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type LegalTab = 'privacy' | 'terms' | 'about';

interface LegalModalProps {
  tab: LegalTab;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export const APP_VERSION = '1.0.0';
export const SUPPORT_EMAIL = 'nmsdeveloperss@gmail.com';

export const LegalModal: React.FC<LegalModalProps> = ({ tab, onChangeTab, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="w-full sm:max-w-lg max-h-[88vh] bg-white rounded-t-2xl sm:rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between gap-4 shrink-0">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 border-b border-gray-100 flex items-center gap-1 shrink-0">
          {(
            [
              { id: 'about', label: 'About' },
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'terms', label: 'Terms of Use' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'border-[#0F5132] text-[#0F5132]'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-5 overflow-y-auto flex-1 text-sm text-gray-700 leading-relaxed space-y-4">
          {tab === 'about' && (
            <>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-gray-900">TallyShop v{APP_VERSION}</h2>
                <p className="text-xs text-gray-500">
                  Offline-first pocket shop, digital receipts, profit tracker, and customer credit ledger.
                </p>
              </div>
              <p>
                Built for small shopkeepers, home bakers, market sellers, tailors, and independent service providers who need fast daily bookkeeping without accounts, monthly lock-ins, or constant internet access.
              </p>
              <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 text-xs">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500">Version</span>
                  <span className="font-mono font-semibold text-gray-900">{APP_VERSION}</span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500">Data storage</span>
                  <span className="font-medium text-gray-900">On-device (Offline)</span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500">Languages</span>
                  <span className="font-medium text-gray-900">8 (including RTL)</span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-gray-500">Support</span>
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="font-medium text-[#0F5132] hover:underline truncate"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </div>
              </div>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-gray-900">Privacy Policy</h2>
                <p className="text-xs text-gray-500">Last updated: December 2026</p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  1. Your data stays on your device
                </h3>
                <p>
                  TallyShop does not require an account or store your shop profile, products, sales, expenses, or customer credit ledger on a central server. All records are stored locally inside your browser or installed app storage.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  2. Online product photo suggestions
                </h3>
                <p>
                  Only when you tap <strong>Suggest images</strong> inside the Catalog editor, the product name and category are sent over HTTPS to fetch publicly licensed photo matches from Wikimedia Commons.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  3. Shared receipts &amp; catalog links
                </h3>
                <p>
                  When you share a catalog link or send a receipt on WhatsApp, you control exactly what is sent and to whom. Catalog share links encode only active item titles, prices, and basic shop contact details inside the link itself.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  4. Backups &amp; deletion
                </h3>
                <p>
                  You can export a full backup (.json) or CSV anytime in Shop Settings, or wipe all local records permanently using <em>Clear sample data &amp; start fresh</em>.
                </p>
              </div>
              <p className="text-xs text-gray-500">
                Questions? Contact <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0F5132] hover:underline">{SUPPORT_EMAIL}</a>.
              </p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-gray-900">Terms of Use</h2>
                <p className="text-xs text-gray-500">Last updated: December 2026</p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  1. Bookkeeping responsibility
                </h3>
                <p>
                  TallyShop helps you organize everyday sales, receipts, expenses, and customer credit notes. It is not a substitute for certified tax, legal, or accounting advice. Please verify figures against your local tax requirements.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  2. Local backups
                </h3>
                <p>
                  Because data is saved on your device, clearing browser storage, resetting your phone, or uninstalling the app may delete records unless you keep a downloaded .json backup file.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  3. Third-party images
                </h3>
                <p>
                  Suggested product photos are sourced from Wikimedia Commons and remain subject to their respective open licenses. You are responsible for ensuring any photo you upload or publish complies with applicable rights.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  4. Availability
                </h3>
                <p>
                  TallyShop is provided “as is” without warranty of uninterrupted availability for optional online features such as image search.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-gray-200 bg-gray-50 shrink-0 flex items-center gap-2.5">
          {tab !== 'about' && (
            <a
              href={tab === 'privacy' ? '/privacy.html' : '/terms.html'}
              className="flex-1 min-h-[42px] inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-800 hover:bg-gray-100"
            >
              Open full page
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`${tab !== 'about' ? 'flex-1' : 'w-full'} min-h-[42px] rounded-xl bg-[#0F5132] text-white text-sm font-semibold hover:bg-[#0B3D25]`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
