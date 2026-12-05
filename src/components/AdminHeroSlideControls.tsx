import React, { useState, useEffect, useMemo } from 'react';
import {
  Upload,
  Save,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Loader2,
  Monitor,
  Smartphone,
  Sparkles,
  Image as ImageIcon,
  Palette,
  Sliders,
  ArrowRight,
  Lock
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  DEFAULT_SCHOOL_LOGO,
  SCHOOL_CONFIG,
  type HeroFitMode,
  type HeroObjectPosition,
  type HeroSlide
} from '../data/schoolData';
import {
  HERO_ALLOWED_MIME_TYPES,
  HERO_MAX_BYTES,
  HERO_RECOMMENDED_SIZE_TEXT,
  checkHeroAspectRatioWarning,
  detectImageDimensionsFromUrl,
  deleteReplacedImageIfUnused,
  processAndUploadImageToSupabase,
  validateHeroImageFile,
  type PipelineStage
} from '../utils/imagePipeline';
import { useImageCropper } from '../context/imageCropperCore';
import { HeroSlideBackground } from './HeroSlideBackground';
import {
  DEFAULT_HERO_BG_COLOR,
  DEFAULT_HERO_OVERLAY_OPACITY,
  HERO_FIT_MODE_OPTIONS,
  HERO_FOCUS_POSITIONS,
  resolveHeroVisualSettings
} from '../utils/heroSettings';

interface AdminHeroSlideControlsProps {
  slideIndex: number;
  onChangeSlideIndex?: (index: number) => void;
  onToast: (msg: string) => void;
}

const PRESET_BG_COLORS = [
  { label: 'Site Navy', hex: '#020617' },
  { label: 'Deep Blue', hex: '#0f172a' },
  { label: 'Royal Ink', hex: '#172554' },
  { label: 'Charcoal', hex: '#111827' }
];

function collectOtherConfigUrls(
  config: ReturnType<typeof useSchoolConfig>['config'],
  excludeHeroIdx: number
): string[] {
  const urls: string[] = [config.logo, config.correspondent?.photo];
  config.heroSlides.forEach((s, i) => {
    if (i !== excludeHeroIdx) {
      urls.push(s.image, s.image_url || '');
    }
  });
  config.facilitiesTabs.forEach((t) => urls.push(t.image));
  config.gallery.forEach((g) => urls.push(g.image));
  config.advertisements.forEach((a) => urls.push(a.image));
  return urls.filter(Boolean);
}

/**
 * Full Admin Hero Background Studio:
 * - Validation (JPG/PNG/WebP, max 5 MB) & recommended size hint
 * - Dimensions display & non-16:9 aspect ratio warning
 * - Fit Mode (contain [default], cover, fill)
 * - 9-Point Focus Grid (object-position)
 * - Background color picker + Blurred Fill toggle behind contained images
 * - Overlay darkness slider (0-80%)
 * - Interactive Desktop (16:9) & Mobile Live Preview matching public HeroSection 1:1
 * - Save, Reset to default, and Remove image with old Supabase Storage cleanup
 */
export const AdminHeroSlideControls: React.FC<AdminHeroSlideControlsProps> = ({
  slideIndex,
  onChangeSlideIndex,
  onToast
}) => {
  const { config, saveConfig } = useSchoolConfig();
  const { requestCroppedImage } = useImageCropper();
  const safeIdx = Math.max(0, Math.min(slideIndex, Math.max(0, config.heroSlides.length - 1)));
  const savedSlide = config.heroSlides[safeIdx] || SCHOOL_CONFIG.heroSlides[0];

  const [draftSlide, setDraftSlide] = useState<HeroSlide>(savedSlide);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'mobile'>('desktop');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [stageMessage, setStageMessage] = useState<string>('');
  const [stageError, setStageError] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);

  // Sync draft whenever admin switches slide or remote config updates
  useEffect(() => {
    setDraftSlide(savedSlide);
    setStageError(null);
  }, [savedSlide]);

  const draftVisual = useMemo(() => resolveHeroVisualSettings(draftSlide), [draftSlide]);
  const savedVisual = useMemo(() => resolveHeroVisualSettings(savedSlide), [savedSlide]);

  // Detect natural image dimensions whenever active preview URL changes
  useEffect(() => {
    let cancelled = false;
    if (!draftVisual.imageUrl) {
      setDimensions(null);
      return;
    }
    void detectImageDimensionsFromUrl(draftVisual.imageUrl).then((dims) => {
      if (!cancelled) setDimensions(dims);
    });
    return () => {
      cancelled = true;
    };
  }, [draftVisual.imageUrl]);

  const aspectWarning = useMemo(
    () => (dimensions ? checkHeroAspectRatioWarning(dimensions.width, dimensions.height) : null),
    [dimensions]
  );

  const hasUnsavedChanges =
    draftVisual.imageUrl !== savedVisual.imageUrl ||
    draftVisual.fitMode !== savedVisual.fitMode ||
    draftVisual.objectPosition !== savedVisual.objectPosition ||
    draftVisual.bgColor !== savedVisual.bgColor ||
    draftVisual.blurredFill !== savedVisual.blurredFill ||
    draftVisual.overlayOpacity !== savedVisual.overlayOpacity;

  const updateHeroConfigSlide = async (updatedSlide: HeroSlide): Promise<{ error: string | null }> => {
    const nextSlides = [...config.heroSlides];
    nextSlides[safeIdx] = updatedSlide;
    const nextConfig = {
      ...config,
      heroSlides: nextSlides
    };
    return saveConfig(nextConfig);
  };

  const handleUploadHeroFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validationErr = validateHeroImageFile(file);
    if (validationErr) {
      setStageError(validationErr);
      setStageMessage('');
      onToast(validationErr);
      return;
    }

    const croppedFile = await requestCroppedImage(file, 'hero', (msg) => {
      setStageError(msg);
      onToast(msg);
    });
    if (!croppedFile) {
      return;
    }

    const previousUrl = savedVisual.imageUrl;
    setUploading(true);
    setStageError(null);
    setStageMessage('Optimizing cropped Hero image...');

    try {
      const result = await processAndUploadImageToSupabase(
        croppedFile,
        'hero',
        (_stage: PipelineStage, detail: string) => {
          setStageMessage(detail);
        },
        {
          allowedMimeTypes: HERO_ALLOWED_MIME_TYPES,
          maxBytes: HERO_MAX_BYTES,
          maxDimensionPx: 1920
        }
      );

      setDimensions({ width: result.width, height: result.height });

      const updatedSlide: HeroSlide = {
        ...draftSlide,
        image: result.publicUrl,
        image_url: result.publicUrl,
        fit_mode: draftVisual.fitMode,
        object_position: draftVisual.objectPosition,
        bg_color: draftVisual.bgColor,
        blurred_fill: draftVisual.blurredFill,
        overlay_opacity: draftVisual.overlayOpacity
      };

      setDraftSlide(updatedSlide);
      const { error } = await updateHeroConfigSlide(updatedSlide);
      if (error) {
        setStageError(`Uploaded image, but database save failed: ${error}`);
        onToast(`Save error: ${error}`);
        return;
      }

      // Clean up previous Hero Storage image once new file is saved safely
      await deleteReplacedImageIfUnused(
        previousUrl,
        result.publicUrl,
        collectOtherConfigUrls(config, safeIdx)
      );

      setStageMessage(
        `Uploaded ${result.width}×${result.height}px (${result.optimizedSizeKb} KB WebP) & published live.`
      );
      onToast(`Hero Slide ${safeIdx + 1} updated and old file cleaned up!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload Hero image.';
      setStageError(msg);
      onToast(msg);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSettings = async () => {
    setSaving(true);
    setStageError(null);
    const normalizedSlide: HeroSlide = {
      ...draftSlide,
      image: draftVisual.imageUrl,
      image_url: draftVisual.imageUrl,
      fit_mode: draftVisual.fitMode,
      object_position: draftVisual.objectPosition,
      bg_color: draftVisual.bgColor,
      blurred_fill: draftVisual.blurredFill,
      overlay_opacity: draftVisual.overlayOpacity
    };
    const { error } = await updateHeroConfigSlide(normalizedSlide);
    setSaving(false);
    if (error) {
      setStageError(error);
      onToast(`Failed to save Hero settings: ${error}`);
      return;
    }
    setStageMessage(`Hero Slide ${safeIdx + 1} settings saved to database & live site.`);
    onToast(`Hero Slide ${safeIdx + 1} fit & display settings saved!`);
  };

  const handleResetToDefault = async () => {
    setSaving(true);
    setStageError(null);
    const factoryDefault =
      SCHOOL_CONFIG.heroSlides[safeIdx] || SCHOOL_CONFIG.heroSlides[0];
    const previousUrl = savedVisual.imageUrl;

    const resetSlide: HeroSlide = {
      ...draftSlide,
      image: factoryDefault.image,
      image_url: factoryDefault.image,
      fit_mode: 'cover',
      object_position: 'center center',
      bg_color: DEFAULT_HERO_BG_COLOR,
      blurred_fill: false,
      overlay_opacity: DEFAULT_HERO_OVERLAY_OPACITY
    };

    setDraftSlide(resetSlide);
    const { error } = await updateHeroConfigSlide(resetSlide);
    setSaving(false);
    if (error) {
      setStageError(error);
      onToast(`Failed to reset Hero slide: ${error}`);
      return;
    }

    await deleteReplacedImageIfUnused(
      previousUrl,
      factoryDefault.image,
      collectOtherConfigUrls(config, safeIdx)
    );
    setStageMessage(`Hero Slide ${safeIdx + 1} reset to default image and fit settings.`);
    onToast(`Hero Slide ${safeIdx + 1} reset to default!`);
  };

  const handleRemoveImage = async () => {
    setSaving(true);
    setStageError(null);
    const previousUrl = savedVisual.imageUrl;

    const clearedSlide: HeroSlide = {
      ...draftSlide,
      image: '',
      image_url: '',
      fit_mode: draftVisual.fitMode,
      object_position: draftVisual.objectPosition,
      bg_color: draftVisual.bgColor,
      blurred_fill: draftVisual.blurredFill,
      overlay_opacity: draftVisual.overlayOpacity
    };

    setDraftSlide(clearedSlide);
    setDimensions(null);
    const { error } = await updateHeroConfigSlide(clearedSlide);
    setSaving(false);
    if (error) {
      setStageError(error);
      onToast(`Failed to remove Hero image: ${error}`);
      return;
    }

    await deleteReplacedImageIfUnused(previousUrl, '', collectOtherConfigUrls(config, safeIdx));
    setStageMessage(`Hero Slide ${safeIdx + 1} image removed. Solid background color active.`);
    onToast(`Hero Slide ${safeIdx + 1} image removed from storage & website!`);
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  return (
    <div
      id="hero-display-studio"
      className="rounded-2xl border border-amber-400/40 bg-slate-50/90 dark:bg-slate-950/80 p-4 sm:p-5 space-y-5"
    >
      {/* Header + Slide Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400">
            Hero Background Display &amp; Live Preview
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            {HERO_RECOMMENDED_SIZE_TEXT} (JPG, PNG, WebP · Max 5 MB)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {config.heroSlides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onChangeSlideIndex?.(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                idx === safeIdx
                  ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              Slide {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Validation Error / Aspect Ratio Warning / Status Feedback */}
      {stageError && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/40 text-xs text-red-700 dark:text-red-300 flex items-center gap-2 font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{stageError}</span>
        </div>
      )}

      {aspectWarning && (
        <div
          role="status"
          className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <span>{aspectWarning}</span>
        </div>
      )}

      {(stageMessage || dimensions) && !stageError && (
        <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 flex flex-wrap items-center justify-between gap-2">
          <span>{stageMessage || `Loaded Hero Slide ${safeIdx + 1} preview settings.`}</span>
          {dimensions && (
            <span className="font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900 text-blue-950 dark:text-amber-300 border border-blue-200 dark:border-blue-800">
              {dimensions.width} × {dimensions.height} px · {(dimensions.width / dimensions.height).toFixed(2)}:1
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left 6 Columns: Fit Mode, 9-Point Focus Grid, Bg Color, Blurred Fill, Overlay Slider & Actions */}
        <div className="xl:col-span-6 space-y-4">
          {/* Upload + Actions Bar */}
          <div className="p-2.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 text-[11px] font-medium text-blue-950 dark:text-blue-200">
            <strong>Recommended Image Size:</strong> 1920 × 1080 px (16:9 Widescreen) · JPG, PNG, or WebP · Max 5 MB
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-950 dark:bg-amber-500 hover:bg-blue-900 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shadow-xs">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Upload className="w-4 h-4 shrink-0" />
              )}
              <span>{uploading ? 'Uploading...' : `Upload Slide ${safeIdx + 1} Image`}</span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                disabled={uploading || saving}
                onChange={handleUploadHeroFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={uploading || saving}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                hasUnsavedChanges
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm ring-2 ring-emerald-500/30'
                  : 'bg-emerald-600/90 hover:bg-emerald-600 text-white'
              }`}
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Saving...' : hasUnsavedChanges ? 'Save*' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={uploading || saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to default</span>
            </button>

            <button
              type="button"
              onClick={handleRemoveImage}
              disabled={uploading || saving || !draftVisual.imageUrl}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove image</span>
            </button>
          </div>

          {/* a) Fit Mode Radio Group */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
              Fit Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {HERO_FIT_MODE_OPTIONS.map((opt) => {
                const selected = draftVisual.fitMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setDraftSlide((prev) => ({
                        ...prev,
                        fit_mode: opt.value as HeroFitMode
                      }))
                    }
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      selected
                        ? 'bg-blue-950 text-white border-blue-950 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500 shadow-xs'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <div className="text-xs font-bold leading-snug">{opt.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        selected ? 'opacity-85' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* b) Focus Position 9-Point Grid + c) Background Color & Blurred Fill */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 9-Point Focus Grid */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Focus Position
                </span>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  {draftVisual.fitMode === 'cover' ? 'Active in Fill mode' : 'Used in Fill mode'}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Hero Image Focus Position 9-Point Grid"
                className="grid grid-cols-3 gap-1.5"
              >
                {HERO_FOCUS_POSITIONS.map((pos) => {
                  const active = draftVisual.objectPosition === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-label={`Focus ${pos.label}`}
                      title={pos.label}
                      onClick={() =>
                        setDraftSlide((prev) => ({
                          ...prev,
                          object_position: pos.value as HeroObjectPosition
                        }))
                      }
                      className={`py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-950 text-white border-blue-950 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-500'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-400'
                      }`}
                    >
                      {pos.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Color Picker + Blurred Fill */}
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`hero-bg-color-${safeIdx}`}
                  className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                >
                  <Palette className="w-3.5 h-3.5 text-amber-500" />
                  <span>Background color behind image</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id={`hero-bg-color-${safeIdx}`}
                  type="color"
                  value={draftVisual.bgColor}
                  onChange={(e) =>
                    setDraftSlide((prev) => ({ ...prev, bg_color: e.target.value }))
                  }
                  className="w-9 h-8 rounded cursor-pointer border border-slate-300 dark:border-slate-700 bg-transparent p-0.5 shrink-0"
                />
                <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {draftVisual.bgColor.toUpperCase()}
                </span>
                <div className="flex items-center gap-1 ml-auto">
                  {PRESET_BG_COLORS.map((preset) => (
                    <button
                      key={preset.hex}
                      type="button"
                      title={preset.label}
                      aria-label={`Preset color ${preset.label}`}
                      onClick={() =>
                        setDraftSlide((prev) => ({ ...prev, bg_color: preset.hex }))
                      }
                      className="w-5 h-5 rounded-full border border-slate-400/60 cursor-pointer shrink-0"
                      style={{ backgroundColor: preset.hex }}
                    />
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draftVisual.blurredFill}
                  onChange={(e) =>
                    setDraftSlide((prev) => ({ ...prev, blurred_fill: e.target.checked }))
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-950 focus:ring-amber-500 cursor-pointer"
                />
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Blurred fill behind image (fills empty bars softly)
                </span>
              </label>
            </div>
          </div>

          {/* d) Overlay Darkness Slider (0–80%) */}
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`hero-overlay-slider-${safeIdx}`}
                className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
              >
                <Sliders className="w-3.5 h-3.5 text-amber-500" />
                <span>Overlay Darkness (Text Contrast)</span>
              </label>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-amber-400">
                {draftVisual.overlayOpacity}%
              </span>
            </div>
            <input
              id={`hero-overlay-slider-${safeIdx}`}
              type="range"
              min={0}
              max={80}
              step={5}
              value={draftVisual.overlayOpacity}
              onChange={(e) =>
                setDraftSlide((prev) => ({
                  ...prev,
                  overlay_opacity: Number(e.target.value)
                }))
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
              <span>0% (No Darkening)</span>
              <span>55% (Recommended)</span>
              <span>80% (Maximum Contrast)</span>
            </div>
          </div>
        </div>

        {/* Right 6 Columns: Live Preview Box (16:9 Desktop + Mobile Toggle) */}
        <div className="xl:col-span-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
              <ImageIcon className="w-4 h-4 text-amber-500" />
              <span>
                LIVE PREVIEW ({previewMode === 'desktop' ? '16:9 Desktop' : 'Mobile 390×844'})
              </span>
            </div>

            <div className="inline-flex rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-0.5">
              <button
                type="button"
                onClick={() => setPreviewMode('desktop')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  previewMode === 'desktop'
                    ? 'bg-blue-950 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode('mobile')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                  previewMode === 'mobile'
                    ? 'bg-blue-950 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-700/80 p-2 sm:p-3 flex justify-center">
            {previewMode === 'desktop' ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden shadow-lg flex items-center text-white">
                <HeroSlideBackground slide={draftSlide} priority />

                {/* Representative Scaled Public Hero Overlay Content */}
                <div className="relative z-10 w-full px-4 sm:px-5 py-3 grid grid-cols-12 gap-3 items-center">
                  <div className="col-span-8 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <img
                        src={logoSrc}
                        alt=""
                        className="w-7 h-7 rounded-full object-contain bg-white border border-amber-400 shrink-0"
                      />
                      <span className="text-[9px] font-semibold text-amber-400 truncate">
                        {draftSlide.subtitle || 'TN State Board · Pre-KG to Class 12'}
                      </span>
                    </div>
                    <div className="font-display font-bold text-xs sm:text-sm leading-tight text-white line-clamp-2">
                      {draftSlide.title || config.name}
                    </div>
                    <p className="text-[9px] text-slate-200/90 line-clamp-2">
                      {draftSlide.description}
                    </p>
                    <div className="pt-1 flex items-center gap-1.5">
                      <span className="px-2 py-1 rounded bg-amber-500 text-slate-950 text-[9px] font-bold inline-flex items-center gap-1">
                        {config.permissions.admissionsOpen ? (
                          <>
                            <span>Apply for Admission</span>
                            <ArrowRight className="w-2.5 h-2.5" />
                          </>
                        ) : (
                          <>
                            <Lock className="w-2.5 h-2.5" />
                            <span>Admissions Closed</span>
                          </>
                        )}
                      </span>
                      <span className="px-2 py-1 rounded bg-white/10 border border-white/20 text-white text-[9px] font-semibold">
                        Contact Us
                      </span>
                    </div>
                  </div>

                  <div className="col-span-4">
                    <div className="p-2 rounded-xl bg-slate-900/80 border border-amber-400/35 text-center space-y-1">
                      <img
                        src={logoSrc}
                        alt=""
                        className="w-8 h-8 rounded-full object-contain bg-white border border-amber-400 mx-auto"
                      />
                      <div className="text-[8px] font-bold text-amber-400 truncate">
                        EST. {config.establishedYear}
                      </div>
                      <div className="text-[8px] font-semibold text-white truncate">
                        {config.name}
                      </div>
                      <div className="px-1.5 py-0.5 rounded bg-amber-500/20 text-[8px] text-amber-300 inline-flex items-center gap-0.5">
                        <Sparkles className="w-2 h-2" />
                        <span>Ad Popup</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative w-[225px] aspect-[390/680] rounded-2xl overflow-hidden border-2 border-slate-700 shadow-lg flex items-center text-white">
                <HeroSlideBackground slide={draftSlide} priority />

                <div className="relative z-10 w-full px-3.5 py-4 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <img
                      src={logoSrc}
                      alt=""
                      className="w-7 h-7 rounded-full object-contain bg-white border border-amber-400 shrink-0"
                    />
                    <span className="text-[8px] font-semibold text-amber-400 line-clamp-2">
                      {draftSlide.subtitle}
                    </span>
                  </div>
                  <div className="font-display font-bold text-sm leading-tight text-white line-clamp-2">
                    {draftSlide.title}
                  </div>
                  <p className="text-[9px] text-slate-200 line-clamp-3">
                    {draftSlide.description}
                  </p>
                  <div className="space-y-1.5">
                    <div className="w-full py-1.5 px-2.5 rounded bg-amber-500 text-slate-950 text-[9px] font-bold text-center">
                      {config.permissions.admissionsOpen ? 'Apply for Admission' : 'Admissions Closed · Info'}
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/80 border border-amber-400/35 text-center space-y-1">
                    <img
                      src={logoSrc}
                      alt=""
                      className="w-10 h-10 rounded-full object-contain bg-white border border-amber-400 mx-auto"
                    />
                    <div className="text-[9px] font-bold text-white truncate">{config.name}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="text-[11px] text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>
              Mode: <strong className="text-slate-800 dark:text-slate-200">{draftVisual.fitMode}</strong> ·
              Focus: <strong className="text-slate-800 dark:text-slate-200">{draftVisual.objectPosition}</strong> ·
              Overlay: <strong className="text-slate-800 dark:text-slate-200">{draftVisual.overlayOpacity}%</strong>
            </span>
            {hasUnsavedChanges ? (
              <span className="text-amber-700 dark:text-amber-400 font-semibold">
                Click Save to publish changes
              </span>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Synced with live Hero
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
