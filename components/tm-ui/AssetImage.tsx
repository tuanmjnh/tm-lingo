'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { resolveVisualAsset } from '@/lib/assetRegistry';

interface AssetImageProps {
  assetRef: string;
  altOverride?: string;
  className?: string;
}

export function AssetImage({
  assetRef,
  altOverride,
  className = 'w-full h-full object-cover',
}: AssetImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const entry = resolveVisualAsset(assetRef);
  const hasFailed = !entry.src || failedSrc === entry.src;

  if (hasFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 ${entry.fallbackBg} text-muted ${className}`}
        role="img"
        aria-label={altOverride ?? entry.alt}
      >
        <ImageOff className="w-7 h-7 text-subtle" aria-hidden="true" />
        <span className="text-sm font-medium">{entry.fallbackText}</span>
      </div>
    );
  }

  return (
    <Image
      src={entry.src}
      alt={altOverride ?? entry.alt}
      width={400}
      height={300}
      sizes="(max-width: 768px) 100vw, 400px"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(entry.src)}
      className={className}
    />
  );
}
