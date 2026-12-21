import React from 'react';

interface BrandMarkProps {
  size?: number;
  variant?: 'emerald' | 'light';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 32,
  variant = 'emerald',
  className = '',
}) => {
  const isLight = variant === 'light';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect
        width="512"
        height="512"
        rx="116"
        fill={isLight ? 'rgba(255,255,255,0.16)' : '#0F5132'}
      />
      <path
        d="M142 104 C142 90 153 78 168 78 H344 C359 78 370 90 370 104 V416 L341 392 L313 416 L284 392 L256 416 L228 392 L199 416 L171 392 L142 416 Z"
        fill="#FFFFFF"
      />
      <rect x="184" y="138" width="144" height="28" rx="14" fill="#0F5132" />
      <rect x="184" y="198" width="102" height="22" rx="11" fill="#0F5132" opacity="0.48" />
      <rect x="184" y="246" width="144" height="22" rx="11" fill="#0F5132" opacity="0.26" />
      <rect x="184" y="294" width="84" height="22" rx="11" fill="#0F5132" opacity="0.26" />
      <circle cx="330" cy="316" r="52" fill="#FFFFFF" />
      <circle cx="330" cy="316" r="42" fill="#146C43" />
      <path
        d="M311 317 L324 330 L351 302"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'dark' | 'light';
  subtitle?: string;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  tone = 'dark',
  subtitle,
  className = '',
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 42 : 32;
  const textClass =
    size === 'sm'
      ? 'text-base'
      : size === 'lg'
      ? 'text-2xl'
      : 'text-lg';
  const colorClass = tone === 'light' ? 'text-white' : 'text-gray-900';

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <BrandMark size={iconSize} variant={tone === 'light' ? 'light' : 'emerald'} />
      <span className="flex flex-col leading-none min-w-0 text-start">
        <span className={`font-display font-bold tracking-tight truncate ${textClass} ${colorClass}`}>
          TallyShop
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 text-[11px] font-medium truncate ${
              tone === 'light' ? 'text-emerald-100/85' : 'text-gray-500'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
};
