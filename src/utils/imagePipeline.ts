import { uploadImageToSupabase } from '../lib/supabase';

export type ImageFolder =
  | 'logo'
  | 'correspondent'
  | 'hero'
  | 'gallery'
  | 'ads'
  | 'toppers'
  | 'general';

export type ImageDisplayMode = 'contain' | 'cover';
export type ImagePosition = 'center' | 'top' | 'bottom' | 'left' | 'right';

export interface ImagePipelineResult {
  publicUrl: string;
  originalSizeKb: number;
  optimizedSizeKb: number;
  width: number;
  height: number;
  format: string;
}

export type PipelineStage =
  | 'validation'
  | 'size-check'
  | 'dimensions'
  | 'webp-optimize'
  | 'supabase-upload'
  | 'cache-refresh'
  | 'completed'
  | 'error';

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_DIMENSION_PX = 1600;
const WEBP_QUALITY = 0.86;

function loadImageDimensions(file: File): Promise<{ img: HTMLImageElement; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ img, width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image dimensions. Please choose a valid image file.'));
    };
    img.src = objectUrl;
  });
}

async function convertToOptimizedWebP(
  img: HTMLImageElement,
  width: number,
  height: number,
  originalName: string
): Promise<{ file: File; outWidth: number; outHeight: number }> {
  let outWidth = width;
  let outHeight = height;

  if (outWidth > MAX_DIMENSION_PX || outHeight > MAX_DIMENSION_PX) {
    const ratio = Math.min(MAX_DIMENSION_PX / outWidth, MAX_DIMENSION_PX / outHeight);
    outWidth = Math.max(1, Math.round(outWidth * ratio));
    outHeight = Math.max(1, Math.round(outHeight * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for WebP optimization.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, outWidth, outHeight);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('WebP conversion failed.'));
      },
      'image/webp',
      WEBP_QUALITY
    );
  });

  const baseName = originalName.replace(/\.[^/.]+$/, '') || 'image';
  const webpFile = new File([blob], `${baseName}.webp`, { type: 'image/webp' });
  return { file: webpFile, outWidth, outHeight };
}

/**
 * Full Admin Image Pipeline:
 * Validation -> File Size Verification -> Dimension Detection -> Automatic Optimization & WebP Conversion
 * -> Supabase Storage Upload -> Cache-Busted Public URL
 */
export async function processAndUploadImageToSupabase(
  file: File,
  folder: ImageFolder = 'general',
  onStage?: (stage: PipelineStage, detail: string) => void
): Promise<ImagePipelineResult> {
  // 1. Image Validation
  onStage?.('validation', `Validating ${file.name}...`);
  if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Invalid file type. Please select an image file (JPG, PNG, WebP).');
  }

  // 2. File Size Verification
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));
  onStage?.('size-check', `Verified file size: ${originalSizeKb} KB`);
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error(`Image is too large (${originalSizeKb} KB). Maximum allowed size is 15 MB.`);
  }

  // 3. Image Dimension Detection
  onStage?.('dimensions', 'Detecting image dimensions...');
  const { img, width, height } = await loadImageDimensions(file);
  onStage?.('dimensions', `Detected ${width} × ${height}px`);

  // 4. Automatic Image Optimization & WebP Conversion
  onStage?.('webp-optimize', 'Optimizing & converting to WebP...');
  let uploadFile: File = file;
  let finalWidth = width;
  let finalHeight = height;
  let format = file.type;

  if (file.type !== 'image/svg+xml') {
    const converted = await convertToOptimizedWebP(img, width, height, file.name);
    uploadFile = converted.file;
    finalWidth = converted.outWidth;
    finalHeight = converted.outHeight;
    format = 'image/webp';
  }

  const optimizedSizeKb = Math.max(1, Math.round(uploadFile.size / 1024));
  onStage?.(
    'webp-optimize',
    `Optimized to ${finalWidth}×${finalHeight}px WebP (${optimizedSizeKb} KB, saved ${Math.max(0, originalSizeKb - optimizedSizeKb)} KB)`
  );

  // 5. Supabase Storage Upload
  onStage?.('supabase-upload', `Uploading to Supabase Storage (${folder}/)...`);
  const rawPublicUrl = await uploadImageToSupabase(uploadFile, folder);

  // 6. Cache Refresh (append version timestamp so CDN & browser render fresh image immediately)
  const separator = rawPublicUrl.includes('?') ? '&' : '?';
  const publicUrl = `${rawPublicUrl}${separator}v=${Date.now()}`;
  onStage?.('cache-refresh', 'Cache refreshed & live URL ready.');
  onStage?.('completed', 'Published to live website!');

  return {
    publicUrl,
    originalSizeKb,
    optimizedSizeKb,
    width: finalWidth,
    height: finalHeight,
    format
  };
}
