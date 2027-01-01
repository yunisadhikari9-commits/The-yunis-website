import { useState } from 'react';

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspectClass?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  fallbackLabel,
  eager = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = src && src.trim().length > 0 && !failed ? src : '';

  if (!validSrc) {
    return (
      <div
        className={`relative flex items-end bg-[#EFECE4] dark:bg-[#1E1C19] p-6 border border-[#DFDBD1] dark:border-[#2E2B26] overflow-hidden ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <span className="font-serif text-base text-[#615D56] dark:text-[#A6A096] leading-snug">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EFECE4] dark:bg-[#1E1C19] ${aspectClass} ${className}`}>
      <img
        src={validSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out"
      />
    </div>
  );
}
