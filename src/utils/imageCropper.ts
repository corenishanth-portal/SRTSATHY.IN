import {
  HERO_ALLOWED_MIME_TYPES,
  HERO_MAX_BYTES,
  validateHeroImageFile
} from './imagePipeline';

export type CropPresetId =
  | 'hero'
  | 'logo'
  | 'correspondent'
  | 'topper'
  | 'facility'
  | 'gallery-standard'
  | 'gallery-wide'
  | 'gallery-tall'
  | 'ad';

export interface CropPreset {
  id: CropPresetId;
  title: string;
  placementLabel: string;
  aspectRatio: number;
  aspectLabel: string;
  outputWidth: number;
  outputHeight: number;
  previewShape: 'rect' | 'circle';
  recommendedHint: string;
  maxBytes: number;
  allowedMimeTypes?: string[];
}

const DEFAULT_MAX_BYTES = 15 * 1024 * 1024;

export const CROP_PRESETS: Record<CropPresetId, CropPreset> = {
  hero: {
    id: 'hero',
    title: 'Hero Banner Background',
    placementLabel: 'Homepage Full-Width Hero',
    aspectRatio: 16 / 9,
    aspectLabel: '16:9 Widescreen',
    outputWidth: 1920,
    outputHeight: 1080,
    previewShape: 'rect',
    recommendedHint: 'Best size: 1920 × 1080 px (16:9) · JPG, PNG, WebP · Max 5 MB',
    maxBytes: HERO_MAX_BYTES,
    allowedMimeTypes: HERO_ALLOWED_MIME_TYPES
  },
  logo: {
    id: 'logo',
    title: 'Official School Logo',
    placementLabel: 'Navbar, Hero Crest & Footer',
    aspectRatio: 1,
    aspectLabel: '1:1 Square / Circle',
    outputWidth: 512,
    outputHeight: 512,
    previewShape: 'circle',
    recommendedHint: 'Best size: 512 × 512 px (1:1 Square Crest)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  correspondent: {
    id: 'correspondent',
    title: 'Correspondent Portrait',
    placementLabel: 'About Us & Correspondent Card',
    aspectRatio: 4 / 5,
    aspectLabel: '4:5 Portrait',
    outputWidth: 800,
    outputHeight: 1000,
    previewShape: 'rect',
    recommendedHint: 'Best size: 800 × 1000 px (4:5 Portrait)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  topper: {
    id: 'topper',
    title: 'Board Topper Student Photo',
    placementLabel: 'Board Exam Toppers Card',
    aspectRatio: 1,
    aspectLabel: '1:1 Square Portrait',
    outputWidth: 512,
    outputHeight: 512,
    previewShape: 'circle',
    recommendedHint: 'Best size: 512 × 512 px (1:1 Square Photo)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  facility: {
    id: 'facility',
    title: 'Campus Facility Photo',
    placementLabel: 'Academics & Facilities Tabs',
    aspectRatio: 3 / 2,
    aspectLabel: '3:2 Landscape',
    outputWidth: 1200,
    outputHeight: 800,
    previewShape: 'rect',
    recommendedHint: 'Best size: 1200 × 800 px (3:2 Landscape)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  'gallery-standard': {
    id: 'gallery-standard',
    title: 'Gallery Photo (Standard)',
    placementLabel: 'Events & Photo Gallery Grid',
    aspectRatio: 4 / 3,
    aspectLabel: '4:3 Landscape',
    outputWidth: 1200,
    outputHeight: 900,
    previewShape: 'rect',
    recommendedHint: 'Best size: 1200 × 900 px (4:3 Landscape)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  'gallery-wide': {
    id: 'gallery-wide',
    title: 'Gallery Photo (Wide)',
    placementLabel: 'Events & Photo Gallery Wide Card',
    aspectRatio: 16 / 9,
    aspectLabel: '16:9 Widescreen',
    outputWidth: 1280,
    outputHeight: 720,
    previewShape: 'rect',
    recommendedHint: 'Best size: 1280 × 720 px (16:9 Widescreen)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  'gallery-tall': {
    id: 'gallery-tall',
    title: 'Gallery Photo (Tall)',
    placementLabel: 'Events & Photo Gallery Portrait Card',
    aspectRatio: 3 / 4,
    aspectLabel: '3:4 Portrait',
    outputWidth: 900,
    outputHeight: 1200,
    previewShape: 'rect',
    recommendedHint: 'Best size: 900 × 1200 px (3:4 Portrait)',
    maxBytes: DEFAULT_MAX_BYTES
  },
  ad: {
    id: 'ad',
    title: 'Advertisement Banner',
    placementLabel: 'Rotating Highlight Pop-Up Modal',
    aspectRatio: 3 / 2,
    aspectLabel: '3:2 Banner',
    outputWidth: 1200,
    outputHeight: 800,
    previewShape: 'rect',
    recommendedHint: 'Best size: 1200 × 800 px (3:2 Banner)',
    maxBytes: DEFAULT_MAX_BYTES
  }
};

export function validateFileForPreset(file: File, preset: CropPreset): string | null {
  if (preset.id === 'hero') {
    return validateHeroImageFile(file);
  }
  if (!file.type || !file.type.startsWith('image/')) {
    return 'Invalid file type. Please choose an image file (JPG, PNG, WebP).';
  }
  if (file.size > preset.maxBytes) {
    const maxMb = Math.round((preset.maxBytes / (1024 * 1024)) * 10) / 10;
    return `Image is too large. Maximum allowed size is ${maxMb} MB.`;
  }
  return null;
}

export interface CropTransformParams {
  naturalWidth: number;
  naturalHeight: number;
  boxWidth: number;
  boxHeight: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  rotation: 0 | 90 | 180 | 270;
}

/**
 * Computes minimum scale so the rotated image fills the crop box edge-to-edge,
 * plus exact max pan bounds in crop-box coordinates.
 */
export function computeCropBounds(
  naturalWidth: number,
  naturalHeight: number,
  boxWidth: number,
  boxHeight: number,
  zoom: number,
  rotation: 0 | 90 | 180 | 270
) {
  const isRotatedOdd = rotation === 90 || rotation === 270;
  const rotW = isRotatedOdd ? naturalHeight : naturalWidth;
  const rotH = isRotatedOdd ? naturalWidth : naturalHeight;

  const baseScale = Math.max(boxWidth / Math.max(1, rotW), boxHeight / Math.max(1, rotH));
  const dispW = rotW * baseScale * zoom;
  const dispH = rotH * baseScale * zoom;

  const maxOffsetX = Math.max(0, (dispW - boxWidth) / 2);
  const maxOffsetY = Math.max(0, (dispH - boxHeight) / 2);

  return { baseScale, maxOffsetX, maxOffsetY, rotW, rotH };
}

/**
 * Exports the exact framed crop viewport to an optimized WebP File at the preset's
 * fixed output dimensions so what Admin previews in the crop box matches 1:1.
 */
export async function renderCroppedWebPFile(
  img: HTMLImageElement,
  originalName: string,
  preset: CropPreset,
  params: CropTransformParams
): Promise<File> {
  const { naturalWidth, naturalHeight, boxWidth, boxHeight, zoom, offsetX, offsetY, rotation } =
    params;
  const { baseScale } = computeCropBounds(
    naturalWidth,
    naturalHeight,
    boxWidth,
    boxHeight,
    zoom,
    rotation
  );

  const canvas = document.createElement('canvas');
  canvas.width = preset.outputWidth;
  canvas.height = preset.outputHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for cropping.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const ratio = preset.outputWidth / Math.max(1, boxWidth);
  const drawScale = baseScale * zoom * ratio;

  ctx.save();
  ctx.translate(preset.outputWidth / 2 + offsetX * ratio, preset.outputHeight / 2 + offsetY * ratio);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(
    img,
    -(naturalWidth * drawScale) / 2,
    -(naturalHeight * drawScale) / 2,
    naturalWidth * drawScale,
    naturalHeight * drawScale
  );
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('Could not encode cropped WebP image.'));
      },
      'image/webp',
      0.86
    );
  });

  const baseName = originalName.replace(/\.[^/.]+$/, '') || 'cropped';
  return new File([blob], `${baseName}.webp`, { type: 'image/webp' });
}
