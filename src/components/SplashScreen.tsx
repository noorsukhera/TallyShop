import React, { useEffect, useState } from 'react';
import { BrandMark } from './BrandLogo';

interface SplashScreenProps {
  onDone: () => void;
  tagline?: string;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDone,
  tagline = 'Pocket shop · Offline ledger',
}) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quickTimer = window.setTimeout(onDone, 180);
      return () => window.clearTimeout(quickTimer);
    }

    const fadeTimer = window.setTimeout(() => setFading(true), 780);
    const endTimer = window.setTimeout(onDone, 1120);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
    };
  }, [onDone]);

  return (
    <div
      role="status"
      aria-label="Loading TallyShop"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0F5132] px-6 transition-opacity duration-300 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center ts-splash-rise">
        <div className="rounded-[26px] p-2 bg-white/10 ring-1 ring-white/15 shadow-2xl">
          <BrandMark size={80} variant="light" />
        </div>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          TallyShop
        </h1>
        <p className="mt-1.5 text-sm font-medium text-emerald-100/85">
          {tagline}
        </p>

        <div className="mt-8 w-36 h-1 rounded-full bg-white/20 overflow-hidden">
          <div className="h-full rounded-full bg-white ts-splash-bar" />
        </div>
      </div>

      <p className="absolute bottom-8 text-xs font-medium text-emerald-200/70 tracking-wide">
        v1.0.0
      </p>
    </div>
  );
};
