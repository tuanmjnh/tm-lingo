'use client';

import Image from 'next/image';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-7 h-7 rounded-lg', px: 28, text: 'text-base' },
  md: { box: 'w-8 h-8 rounded-[9px]', px: 32, text: 'text-xl' },
  lg: { box: 'w-11 h-11 rounded-xl', px: 44, text: 'text-2xl' },
  xl: { box: 'w-16 h-16 rounded-2xl', px: 64, text: 'text-3xl' },
} as const;

export const BRAND_ICON_SRC = '/pwa-192x192.png';

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  className = '',
}: BrandLogoProps) {
  const styles = SIZE_MAP[size];

  return (
    <span
      className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none ${className}`}
    >
      <Image
        src={BRAND_ICON_SRC}
        alt="TM-Lingo"
        width={styles.px}
        height={styles.px}
        referrerPolicy="no-referrer"
        className={`${styles.box} object-cover shadow-soft shrink-0`}
      />
      {showWordmark && (
        <span
          className={`font-display ${styles.text} font-bold tracking-tight text-strong`}
        >
          TM-Lingo
        </span>
      )}
    </span>
  );
}
