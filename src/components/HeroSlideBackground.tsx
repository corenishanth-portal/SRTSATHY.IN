import React, { useState, useEffect } from 'react';
import type { HeroSlide } from '../data/schoolData';
import {
  DEFAULT_HERO_BG_COLOR,
  FALLBACK_HERO_IMAGE,
  resolveHeroVisualSettings
} from '../utils/heroSettings';

interface HeroSlideBackgroundProps {
  slide: Partial<HeroSlide>;
  priority?: boolean;
  className?: string;
  altText?: string;
}

/**
 * Shared Hero background renderer used by both the Admin Live Preview and Public HeroSection
 * so fit mode, focus position, background color, blurred fill, and overlay darkness match 1:1.
 */
export const HeroSlideBackground: React.FC<HeroSlideBackgroundProps> = ({
  slide,
  priority = false,
  className = '',
  altText
}) => {
  const settings = resolveHeroVisualSettings(slide);
  const [imgFailed, setImgFailed] = useState(false);

  const resolvedAlt =
    altText?.trim() ||
    slide.title?.trim() ||
    slide.subtitle?.trim() ||
    'SRT Universal School Campus Showcase, Sathyamangalam';

  useEffect(() => {
    setImgFailed(false);
  }, [settings.imageUrl]);

  const activeImageSrc = settings.imageUrl
    ? imgFailed
      ? FALLBACK_HERO_IMAGE
      : settings.imageUrl
    : '';

  return (
    <div
      className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none ${className}`}
      style={{ backgroundColor: settings.bgColor }}
      aria-hidden="true"
    >
      {/* Optional soft ambient blurred copy behind contained full image */}
      {activeImageSrc && settings.blurredFill && settings.fitMode === 'contain' && (
        <img
          src={activeImageSrc}
          alt={`${resolvedAlt} backdrop`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-55"
          style={{ objectPosition: settings.objectPosition }}
        />
      )}

      {/* Main configurable Hero image layer */}
      {activeImageSrc && (
        <img
          key={activeImageSrc}
          src={activeImageSrc}
          alt={resolvedAlt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          onError={() => {
            if (!imgFailed) setImgFailed(true);
          }}
          className="relative w-full h-full"
          style={{
            objectFit: settings.fitMode,
            objectPosition: settings.objectPosition
          }}
        />
      )}

      {/* Configurable dark overlay (0–80%) matching Admin slider exactly */}
      <div
        className="absolute inset-0 w-full h-full"
        style={{
          backgroundColor: `rgba(2, 6, 23, ${settings.overlayOpacity / 100})`
        }}
      />
    </div>
  );
};
