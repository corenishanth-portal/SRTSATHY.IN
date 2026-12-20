import { uploadImageToSupabase, deleteImageFromSupabase } from '../lib/supabase';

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

const MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 MB default for non-hero assets
const DEFAULT_MAX_DIMENSION_PX = 1600;
const WEBP_QUALITY = 0.86;

export const HERO_MAX_BYTES = 5 * 1024 * 1024; // 5 MB max for hero background uploads
export const HERO_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const HERO_ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const HERO_RECOMMENDED_SIZE_TEXT =
  'Best size: 1920x1080 (16:9). Keep important content in the center.';

export interface ImageUploadOptions {
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
  maxBytes?: number;
  maxDimensionPx?: number;
}

/**
 * Validates Hero background image file type (JPG/PNG/WebP only) and size (<= 5 MB).
 * Returns an explicit error string or null if valid.
 */
export function validateHeroImageFile(file: {
  name: string;
  type?: string;
  size: number;
}): string | null {
  const mime = (file.type || '').toLowerCase().trim();
  const nameLower = (file.name || '').toLowerCase();
  const hasAllowedExt = HERO_ALLOWED_EXTENSIONS.some((ext) => nameLower.endsWith(ext));
  const hasAllowedMime = HERO_ALLOWED_MIME_TYPES.includes(mime);

  if (!hasAllowedMime && !(mime === '' && hasAllowedExt)) {
    return 'Invalid Hero image format. Only JPG, PNG, and WebP images are allowed.';
  }
  if (file.size > HERO_MAX_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Hero image is too large (${sizeMb} MB). Maximum allowed size is 5 MB.`;
  }
  return null;
}

/**
 * Checks whether an image's aspect ratio is far from the 16:9 recommended widescreen Hero ratio.
 * Returns a warning string or null if within normal widescreen bounds.
 */
export function checkHeroAspectRatioWarning(width: number, height: number): string | null {
  if (!width || !height || width <= 0 || height <= 0) return null;
  const targetRatio = 16 / 9;
  const actualRatio = width / height;
  const relativeDiff = Math.abs(actualRatio - targetRatio) / targetRatio;

  if (relativeDiff > 0.25) {
    return `Image resolution is ${width}×${height}px (${actualRatio.toFixed(
      2
    )}:1), which is far from 16:9. Use "Fit Full Image (no crop)" so important content is not cut off.`;
  }
  return null;
}

/**
 * Loads natural dimensions for an already-uploaded image URL in the browser.
 */
export function detectImageDimensionsFromUrl(
  url: string
): Promise<{ width: number; height: number } | null> {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    const probe = new Image();
    probe.onload = () => {
      resolve(
        probe.naturalWidth > 0 && probe.naturalHeight > 0
          ? { width: probe.naturalWidth, height: probe.naturalHeight }
          : null
      );
    };
    probe.onerror = () => resolve(null);
    probe.src = url;
  });
}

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
  originalName: string,
  maxDimensionPx = DEFAULT_MAX_DIMENSION_PX,
  quality = WEBP_QUALITY
): Promise<{ file: File; outWidth: number; outHeight: number }> {
  let outWidth = width;
  let outHeight = height;

  if (outWidth > maxDimensionPx || outHeight > maxDimensionPx) {
    const ratio = Math.min(maxDimensionPx / outWidth, maxDimensionPx / outHeight);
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
      quality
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
  onStage?: (stage: PipelineStage, detail: string) => void,
  options?: ImageUploadOptions
): Promise<ImagePipelineResult> {
  const effectiveMaxBytes =
    options?.maxBytes ?? (folder === 'hero' ? HERO_MAX_BYTES : MAX_INPUT_BYTES);
  const folderMaxDim =
    folder === 'hero'
      ? 1920
      : folder === 'toppers' || folder === 'logo' || folder === 'correspondent'
      ? 512
      : 1200;
  const folderQuality =
    folder === 'toppers' || folder === 'logo' || folder === 'correspondent' ? 0.8 : 0.82;
  const effectiveMaxDim = options?.maxDimensionPx ?? folderMaxDim;

  // 1. Image Validation
  onStage?.('validation', `Validating ${file.name}...`);
  if (folder === 'hero' || options?.allowedMimeTypes) {
    const allowedMimes = options?.allowedMimeTypes ?? HERO_ALLOWED_MIME_TYPES;
    const allowedExts = options?.allowedExtensions ?? HERO_ALLOWED_EXTENSIONS;
    const mime = (file.type || '').toLowerCase().trim();
    const extOk = allowedExts.some((ext) => file.name.toLowerCase().endsWith(ext));
    if (!allowedMimes.includes(mime) && !(mime === '' && extOk)) {
      throw new Error('Invalid image format. Only JPG, PNG, and WebP images are allowed.');
    }
  } else if (!file.type || !file.type.startsWith('image/')) {
    throw new Error('Invalid file type. Please select an image file (JPG, PNG, WebP).');
  }

  // 2. File Size Verification
  const originalSizeKb = Math.max(1, Math.round(file.size / 1024));
  onStage?.('size-check', `Verified file size: ${originalSizeKb} KB`);
  if (file.size > effectiveMaxBytes) {
    const maxMb = Math.round((effectiveMaxBytes / (1024 * 1024)) * 10) / 10;
    throw new Error(`Image is too large (${originalSizeKb} KB). Maximum allowed size is ${maxMb} MB.`);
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
    const converted = await convertToOptimizedWebP(
      img,
      width,
      height,
      file.name,
      effectiveMaxDim,
      folderQuality
    );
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

  // 5. Cloudflare R2 Storage Upload
  onStage?.('supabase-upload', `Uploading to Cloudflare R2 Storage (${folder}/)...`);
  const rawPublicUrl = await uploadImageToSupabase(uploadFile, folder);

  // 6. Cache Refresh (append version timestamp for remote Storage URLs; keep data: URIs intact)
  let publicUrl = rawPublicUrl;
  if (!rawPublicUrl.startsWith('data:')) {
    const separator = rawPublicUrl.includes('?') ? '&' : '?';
    publicUrl = `${rawPublicUrl}${separator}v=${Date.now()}`;
  }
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

/**
 * Safely deletes a previously uploaded image from Supabase Storage when replaced or removed,
 * provided the URL is not still referenced elsewhere in the site configuration.
 */
export async function deleteReplacedImageIfUnused(
  previousUrl: string | undefined | null,
  newUrl: string | undefined | null,
  otherReferencedUrls: string[] = []
): Promise<void> {
  const prevClean = (previousUrl || '').split('?')[0].trim();
  const nextClean = (newUrl || '').split('?')[0].trim();
  if (!prevClean || prevClean === nextClean) return;

  const stillReferenced = otherReferencedUrls.some(
    (u) => (u || '').split('?')[0].trim() === prevClean
  );
  if (stillReferenced) return;

  await deleteImageFromSupabase(previousUrl);
}
