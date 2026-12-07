import React, { useState, useEffect } from 'react';
import { GraduationCap } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackTitle,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-slate-200 p-2 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'SRT School Campus Illustration'}
        title={fallbackTitle || alt || 'SRT School Campus'}
      >
        <GraduationCap className="w-6 h-6 text-amber-400 shrink-0" />
        <span className="mt-1 text-[10px] leading-tight font-medium tracking-wide text-slate-300 max-w-full line-clamp-2 break-words">
          {fallbackTitle || alt || 'SRT School'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || 'SRT Universal School, Sathyamangalam'}
      loading={loading}
      decoding={decoding}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
};
