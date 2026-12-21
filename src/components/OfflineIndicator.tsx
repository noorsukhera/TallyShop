import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { t } from '../i18n/translations';
import type { LanguageCode } from '../types';

export const OfflineIndicator: React.FC<{ language?: LanguageCode }> = ({ language }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 start-4 z-50 flex items-center gap-2 rounded-lg bg-amber-900 text-amber-50 px-3 py-2 text-xs font-medium shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t(language, 'offline_banner')}</span>
    </div>
  );
};
