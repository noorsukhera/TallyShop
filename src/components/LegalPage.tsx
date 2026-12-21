import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SUPPORT_EMAIL } from './LegalModal';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({ mode, onBack }) => {
  return (
    <div className="min-h-screen bg-[#F8FAF9] text-gray-900 flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-w-0 flex items-center hover:opacity-90 transition-opacity"
          >
            <BrandLogo size="sm" />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-lg bg-[#0F5132]/10 text-[#0F5132] text-xs font-semibold hover:bg-[#0F5132]/15 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            Open App
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <article className="bg-white border border-gray-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6 text-sm text-gray-600 leading-relaxed">
          {mode === 'privacy' ? (
            <>
              <div className="border-b border-gray-200 pb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F5132] mb-1">
                  Legal &amp; Privacy
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                  Privacy Policy
                </h1>
                <p className="mt-2 text-xs text-gray-500">
                  <strong>App:</strong> TallyShop &middot; <strong>Developer:</strong> NMS Developers &middot;{' '}
                  <strong>Last updated:</strong> December 2026
                </p>
              </div>

              <div className="rounded-xl bg-[#E8F3ED] border border-[#CCE3D6] px-4 py-3 text-sm text-[#0B3D25]">
                <strong>Short version:</strong> TallyShop works offline and stores your shop data directly on your device. We do not require an account, do not run tracking ads, and do not collect or sell your personal or business records.
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">1. Data Stored on Your Device</h2>
                <p>
                  TallyShop does not require user sign-up or store your shop profile, product catalog, sales, receipts, expenses, or customer credit ledger on any central server operated by NMS Developers. All records are saved locally in your browser or installed app storage (<code>localStorage</code>).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">2. Personal Data We Collect</h2>
                <p>
                  We do <strong>not</strong> collect, upload, rent, or sell personal information, contact lists, financial records, location data, or advertising identifiers. Because data remains on your device, we cannot view or recover your shop records.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">3. Optional Online Product Photo Suggestions</h2>
                <p>
                  Only when you choose to tap <strong>Suggest images</strong> inside the Catalog editor, the product name and category you enter are sent over HTTPS to search publicly licensed photo results from Wikimedia Commons. No customer names, phone numbers, prices, or sales data are included in these requests.
                </p>
                <p>
                  You may also upload photos directly from your device instead of using online image search. Images you select from your device are kept locally in your app storage.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">4. Shared Receipts &amp; Catalog Links</h2>
                <p>
                  When you choose to share a catalog link or send a receipt through WhatsApp or another app on your phone, you control exactly what is shared and with whom. Catalog share links encode only active item names, prices, and basic shop contact details inside the link itself.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">5. Backups, Control &amp; Data Deletion</h2>
                <p>
                  You can export a full backup (<code>.json</code>) or profit report (<code>.csv</code>) anytime from <strong>Settings</strong>, or wipe all local records permanently using <em>Clear sample data &amp; start fresh</em>. Clearing browser/app storage or uninstalling TallyShop also deletes all local records.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">6. Analytics &amp; Advertising</h2>
                <p>
                  TallyShop does not include third-party advertising SDKs, behavioral tracking pixels, or analytics services that monitor your activity across apps or websites.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">7. Children’s Privacy</h2>
                <p>
                  TallyShop is a business bookkeeping tool intended for shopkeepers and independent sellers. It is not directed to children under 13 and does not knowingly collect personal information from children.
                </p>
              </section>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
                <strong className="text-gray-900">Contact Us</strong>
                <p className="mt-1">
                  Questions about this Privacy Policy? Email NMS Developers at{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0F5132] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="border-b border-gray-200 pb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0F5132] mb-1">
                  Legal
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                  Terms of Use
                </h1>
                <p className="mt-2 text-xs text-gray-500">
                  <strong>App:</strong> TallyShop &middot; <strong>Developer:</strong> NMS Developers &middot;{' '}
                  <strong>Last updated:</strong> December 2026
                </p>
              </div>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">1. Bookkeeping Responsibility</h2>
                <p>
                  TallyShop helps you organize everyday sales, digital receipts, expenses, and customer credit notes. It is not a substitute for certified tax, legal, or accounting advice. Please verify figures against your local tax requirements.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">2. Local Backups</h2>
                <p>
                  Because data is saved on your device, clearing browser storage, resetting your phone, or uninstalling the app may delete records unless you keep a downloaded <code>.json</code> backup file.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">3. Third-Party Images</h2>
                <p>
                  Suggested product photos are sourced from Wikimedia Commons and remain subject to their respective open licenses. You are responsible for ensuring any photo you upload or publish complies with applicable rights.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">4. Availability</h2>
                <p>
                  TallyShop is provided “as is” without warranty of uninterrupted availability for optional online features such as image search.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-gray-900">5. Contact</h2>
                <p>
                  Questions regarding these Terms of Use can be sent to{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0F5132] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                  .
                </p>
              </section>
            </>
          )}
        </article>
      </main>

      <footer className="max-w-3xl w-full mx-auto px-4 sm:px-6 pb-8 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
        <span>&copy; 2026 NMS Developers &middot; TallyShop</span>
        <div className="flex items-center gap-4">
          <a href="/privacy.html" className="hover:text-[#0F5132] hover:underline">
            Privacy Policy
          </a>
          <a href="/terms.html" className="hover:text-[#0F5132] hover:underline">
            Terms of Use
          </a>
        </div>
      </footer>
    </div>
  );
};
