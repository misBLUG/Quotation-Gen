import { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductImageProps {
  src: string;
  alt: string;
  sku: string;
  className?: string;
}

export function ProductImage({ src, alt, sku, className = '' }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-light-surface-container-low text-light-secondary gap-1 p-2 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="w-7 h-7 opacity-70" aria-hidden="true" />
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {sku}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
