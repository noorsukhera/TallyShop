import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { t } from '../i18n/translations';
import type { LanguageCode } from '../types';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'panel';
  language?: LanguageCode;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  language,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          variant === 'panel'
            ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-[#0F5132] bg-[#0F5132]/8 hover:bg-[#0F5132]/14 rounded-lg transition-colors whitespace-nowrap shrink-0'
            : 'w-full flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 text-xs font-medium text-[#0F5132] border border-[#0F5132]/25 hover:bg-[#0F5132]/5 rounded-lg transition-colors whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        {t(language, 'install_app')}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'panel'
              ? 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 text-sm font-medium text-[#111827] border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors whitespace-nowrap shrink-0'
              : 'w-full flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 text-xs font-medium text-gray-700 border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-4 h-4 shrink-0" />
          Add to Home Screen
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 p-0 sm:p-4">
            <div className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl border border-gray-200">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-base font-semibold text-gray-900">Install on iPhone or iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-gray-600 list-decimal list-inside">
                <li>Tap the Share button in Safari’s toolbar.</li>
                <li>Scroll down and choose Add to Home Screen.</li>
                <li>Tap Add so TallyShop opens offline like an app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-[#0F5132] text-white text-sm font-medium hover:bg-[#0B3D25] transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
