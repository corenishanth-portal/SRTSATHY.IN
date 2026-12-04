import React, { useState, useEffect } from 'react';
import type { HeroFitMode, HeroObjectPosition, HeroSlide } from '../data/schoolData';

export const DEFAULT_HERO_BG_COLOR = '#020617';
export const DEFAULT_HERO_OVERLAY_OPACITY = 55;
export const FALLBACK_HERO_IMAGE = '/assets/images/hero_campus_main_1794568487684.jpg';

export const HERO_FIT_MODE_OPTIONS: {
  value: HeroFitMode;
  label: string;
  hint: string;
}[] = [
  {
    value: 'cover',
    label: 'Fill Screen (Full Size)',
    hint: 'Full width & height, no black bars'
  },
  {
    value: 'contain',
    label: 'Fit Full Image (no crop)',
    hint: 'Shows 100% of image edges'
  },
  {
    value: 'fill',
    label: 'Stretch to Screen',
    hint: 'Stretches to match box exactly'
  }
];

export const HERO_FOCUS_POSITIONS: {
  value: HeroObjectPosition;
  shortLabel: string;
  label: string;
}[] = [
  { value: 'left top', shortLabel: 'TL', label: 'Top Left' },
  { value: 'center top', shortLabel: 'T', label: 'Top' },
  { value: 'right top', shortLabel: 'TR', label: 'Top Right' },
  { value: 'left center', shortLabel: 'L', label: 'Left' },
  { value: 'center center', shortLabel: 'C', label: 'Center' },
  { value: 'right center', shortLabel: 'R', label: 'Right' },
  { value: 'left bottom', shortLabel: 'BL', label: 'Bottom Left' },
  { value: 'center bottom', shortLabel: 'B', label: 'Bottom' },
  { value: 'right bottom', shortLabel: 'BR', label: 'Bottom Right' }
];

const VALID_POSITIONS = new Set<HeroObjectPosition>(HERO_FOCUS_POSITIONS.map((p) => p.value));

export interface ResolvedHeroVisualSettings {
  imageUrl: string;
  fitMode: HeroFitMode;
  objectPosition: HeroObjectPosition;
  bgColor: string;
  blurredFill: boolean;
  overlayOpacity: number;
}

/**
 * Normalizes a HeroSlide (including legacy records without fit settings) into safe defaults.
 */
export function resolveHeroVisualSettings(
  slide?: Partial<HeroSlide> | null
): ResolvedHeroVisualSettings {
  const rawUrl = slide?.image_url !== undefined ? slide.image_url : slide?.image ?? '';
  const imageUrl = (rawUrl || '').trim();

  const fitMode: HeroFitMode =
    slide?.fit_mode === 'contain' || slide?.fit_mode === 'fill' || slide?.fit_mode === 'cover'
      ? slide.fit_mode
      : 'cover';

  const objectPosition: HeroObjectPosition =
    slide?.object_position && VALID_POSITIONS.has(slide.object_position)
      ? slide.object_position
      : 'center center';

  const rawBg = (slide?.bg_color || '').trim();
  const bgColor = /^#[0-9a-fA-F]{3,8}$/.test(rawBg) ? rawBg : DEFAULT_HERO_BG_COLOR;

  const blurredFill = Boolean(slide?.blurred_fill);

  const rawOverlay =
    typeof slide?.overlay_opacity === 'number' && !Number.isNaN(slide.overlay_opacity)
      ? slide.overlay_opacity
      : DEFAULT_HERO_OVERLAY_OPACITY;
  const overlayOpacity = Math.max(0, Math.min(80, Math.round(rawOverlay)));

  return {
    imageUrl,
    fitMode,
    objectPosition,
    bgColor,
    blurredFill,
    overlayOpacity
  };
}

interface HeroSlideBackgroundProps {
  slide: Partial<HeroSlide>;
  priority?: boolean;
  className?: string;
}

/**
 * Shared Hero background renderer used by both the Admin Live Preview and Public HeroSection
 * so fit mode, focus position, background color, blurred fill, and overlay darkness match 1:1.
 */
export const HeroSlideBackground: React.FC<HeroSlideBackgroundProps> = ({
  slide,
  priority = false,
  className = ''
}) => {
  const settings = resolveHeroVisualSettings(slide);
  const [imgFailed, setImgFailed] = useState(false);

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
          alt=""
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
          alt=""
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
