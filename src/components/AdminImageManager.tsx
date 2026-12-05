import React, { useState } from 'react';
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  RefreshCw,
  Image as ImageIcon,
  Maximize2,
  Move
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { EditableSectionCard } from './EditableSectionCard';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';
import { deleteImageFromSupabase } from '../lib/supabase';
import {
  processAndUploadImageToSupabase,
  deleteReplacedImageIfUnused,
  type ImageDisplayMode,
  type ImagePosition,
  type PipelineStage,
  type ImagePipelineResult,
  type ImageFolder
} from '../utils/imagePipeline';
import { AdminHeroSlideControls } from './AdminHeroSlideControls';
import { SafeImage } from './SafeImage';
import { useImageCropper } from '../context/imageCropperCore';
import type { CropPresetId } from '../utils/imageCropper';

interface AdminImageManagerProps {
  onToast: (msg: string) => void;
}

type TargetSlotId =
  | 'logo'
  | 'correspondent'
  | 'hero-0'
  | 'hero-1'
  | 'hero-2'
  | 'facility-0'
  | 'gallery-0';

const TARGET_SLOTS: {
  id: TargetSlotId;
  label: string;
  folder: ImageFolder;
  presetId: CropPresetId;
  recommendedSize: string;
}[] = [
  {
    id: 'logo',
    label: 'Official School Logo',
    folder: 'logo',
    presetId: 'logo',
    recommendedSize: 'Recommended: 512 × 512 px (1:1 Square)'
  },
  {
    id: 'correspondent',
    label: 'Correspondent Portrait',
    folder: 'correspondent',
    presetId: 'correspondent',
    recommendedSize: 'Recommended: 800 × 1000 px (4:5 Portrait)'
  },
  {
    id: 'hero-0',
    label: 'Hero Banner Slide 1',
    folder: 'hero',
    presetId: 'hero',
    recommendedSize: 'Recommended: 1920 × 1080 px (16:9 Widescreen, Max 5 MB)'
  },
  {
    id: 'hero-1',
    label: 'Hero Banner Slide 2',
    folder: 'hero',
    presetId: 'hero',
    recommendedSize: 'Recommended: 1920 × 1080 px (16:9 Widescreen, Max 5 MB)'
  },
  {
    id: 'hero-2',
    label: 'Hero Banner Slide 3',
    folder: 'hero',
    presetId: 'hero',
    recommendedSize: 'Recommended: 1920 × 1080 px (16:9 Widescreen, Max 5 MB)'
  },
  {
    id: 'facility-0',
    label: 'Facility Tab 1 Photo',
    folder: 'gallery',
    presetId: 'facility',
    recommendedSize: 'Recommended: 1200 × 800 px (3:2 Landscape)'
  },
  {
    id: 'gallery-0',
    label: 'Latest Gallery Photo',
    folder: 'gallery',
    presetId: 'gallery-standard',
    recommendedSize: 'Recommended: 1200 × 900 px (4:3 Landscape)'
  }
];

const PIPELINE_STEPS: { key: PipelineStage; label: string }[] = [
  { key: 'validation', label: 'Image Validation' },
  { key: 'size-check', label: 'File Size Verification' },
  { key: 'dimensions', label: 'Dimension Detection' },
  { key: 'webp-optimize', label: 'Auto Optimize & WebP' },
  { key: 'supabase-upload', label: 'Supabase Storage Upload' },
  { key: 'cache-refresh', label: 'Cache Refresh & DB Save' },
  { key: 'completed', label: 'Live Website Update' }
];

export const AdminImageManager: React.FC<AdminImageManagerProps> = ({ onToast }) => {
  const { config, updateConfig } = useSchoolConfig();
  const { requestCroppedImage } = useImageCropper();
  const [selectedSlot, setSelectedSlot] = useState<TargetSlotId>('hero-0');
  const [displayMode, setDisplayMode] = useState<ImageDisplayMode>('contain');
  const [imagePosition, setImagePosition] = useState<ImagePosition>('center');
  const [uploading, setUploading] = useState(false);
  const [activeStage, setActiveStage] = useState<PipelineStage | null>(null);
  const [stageMessage, setStageMessage] = useState<string>('');
  const [lastResult, setLastResult] = useState<ImagePipelineResult | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const getCurrentSlotUrl = (): string => {
    switch (selectedSlot) {
      case 'logo':
        return config.logo || DEFAULT_SCHOOL_LOGO;
      case 'correspondent':
        return config.correspondent.photo;
      case 'hero-0':
        return config.heroSlides[0]?.image || '';
      case 'hero-1':
        return config.heroSlides[1]?.image || '';
      case 'hero-2':
        return config.heroSlides[2]?.image || '';
      case 'facility-0':
        return config.facilitiesTabs[0]?.image || '';
      case 'gallery-0':
        return config.gallery[0]?.image || '';
    }
  };

  const applySlotUrl = (newUrl: string) => {
    updateConfig((prev) => {
      switch (selectedSlot) {
        case 'logo':
          return { ...prev, logo: newUrl };
        case 'correspondent':
          return { ...prev, correspondent: { ...prev.correspondent, photo: newUrl } };
        case 'hero-0':
        case 'hero-1':
        case 'hero-2': {
          const idx = Number(selectedSlot.split('-')[1]);
          const next = [...prev.heroSlides];
          if (next[idx]) next[idx] = { ...next[idx], image: newUrl };
          return { ...prev, heroSlides: next };
        }
        case 'facility-0': {
          const next = [...prev.facilitiesTabs];
          if (next[0]) next[0] = { ...next[0], image: newUrl };
          return { ...prev, facilitiesTabs: next };
        }
        case 'gallery-0': {
          const next = [...prev.gallery];
          if (next[0]) next[0] = { ...next[0], image: newUrl };
          return { ...prev, gallery: next };
        }
      }
    });
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const slotMeta = TARGET_SLOTS.find((s) => s.id === selectedSlot) || TARGET_SLOTS[0];

    const croppedFile = await requestCroppedImage(file, slotMeta.presetId, (msg) => {
      setErrorText(msg);
      onToast(msg);
    });
    if (!croppedFile) {
      e.target.value = '';
      return;
    }

    const previousUrl = getCurrentSlotUrl();
    setUploading(true);
    setErrorText(null);
    setLastResult(null);

    try {
      const result = await processAndUploadImageToSupabase(
        croppedFile,
        slotMeta.folder,
        (stage, detail) => {
          setActiveStage(stage);
          setStageMessage(detail);
        }
      );
      setLastResult(result);
      applySlotUrl(result.publicUrl);
      await deleteReplacedImageIfUnused(previousUrl, result.publicUrl, [
        config.logo,
        config.correspondent?.photo,
        ...config.heroSlides.map((s) => s.image),
        ...config.gallery.map((g) => g.image),
        ...config.advertisements.map((a) => a.image)
      ].filter((u) => (u || '').split('?')[0] !== (previousUrl || '').split('?')[0]));
      onToast(`${slotMeta.label} optimized to WebP, uploaded to Supabase & published live!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload pipeline failed.';
      setActiveStage('error');
      setErrorText(msg);
      onToast(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteOrReset = async () => {
    const slotMeta = TARGET_SLOTS.find((s) => s.id === selectedSlot) || TARGET_SLOTS[0];
    const existingUrl = getCurrentSlotUrl();
    await deleteImageFromSupabase(existingUrl);
    const fallbackUrl =
      selectedSlot === 'logo'
        ? DEFAULT_SCHOOL_LOGO
        : '/assets/images/hero_campus_main_1794568487684.jpg';
    applySlotUrl(fallbackUrl);
    setLastResult(null);
    setActiveStage('completed');
    setStageMessage(`${slotMeta.label} deleted from Supabase Storage & reset.`);
    onToast(`${slotMeta.label} deleted from Supabase Storage & Database.`);
  };

  const selectedSlotMeta = TARGET_SLOTS.find((s) => s.id === selectedSlot) || TARGET_SLOTS[0];
  const currentUrl = getCurrentSlotUrl();
  const objectFitClass = displayMode === 'contain' ? 'object-contain' : 'object-cover';
  const objectPosClass =
    imagePosition === 'top'
      ? 'object-top'
      : imagePosition === 'bottom'
      ? 'object-bottom'
      : imagePosition === 'left'
      ? 'object-left'
      : imagePosition === 'right'
      ? 'object-right'
      : 'object-center';

  const currentStageIndex = activeStage
    ? PIPELINE_STEPS.findIndex((s) => s.key === activeStage)
    : -1;

  const isHeroSlot =
    selectedSlot === 'hero-0' || selectedSlot === 'hero-1' || selectedSlot === 'hero-2';
  const heroSlotIndex = isHeroSlot ? Number(selectedSlot.split('-')[1]) : 0;

  return (
    <EditableSectionCard
      title="Part 2 · Website Media Pipeline (WebP + school_config)"
      subtitle="Upload & preview images first — click Save Changes to publish to Supabase"
      onSaved={onToast}
      className="bg-white dark:bg-slate-900 border-2 border-blue-900/20 dark:border-amber-500/30 shadow-xs"
    >
    <section
      aria-label="Part 2: Media Upload & Display Settings"
      className="space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800 dark:text-amber-400">
            Part 2 · Website Media Pipeline (WebP + school_config)
          </div>
          <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            Image Upload, WebP Optimization, Display Mode &amp; Live Publish
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select Image Section"
            value={selectedSlot}
            onChange={(e) => setSelectedSlot(e.target.value as TargetSlotId)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
          >
            {TARGET_SLOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
            No Cropping · Auto WebP · Cache Refresh
          </span>
        </div>
      </div>

      {isHeroSlot ? (
        <AdminHeroSlideControls
          slideIndex={heroSlotIndex}
          onChangeSlideIndex={(idx) => setSelectedSlot(`hero-${idx}` as TargetSlotId)}
          onToast={onToast}
        />
      ) : (
        <>
          {/* Pipeline Status Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {PIPELINE_STEPS.map((step, idx) => {
          const done = activeStage === 'completed' || (currentStageIndex >= idx && activeStage !== 'error');
          const active = activeStage === step.key && uploading;
          return (
            <div
              key={step.key}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                done
                  ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                  : active
                  ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {active ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{step.label}</span>
            </div>
          );
        })}
      </div>

      {stageMessage && !errorText && (
        <div className="px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-xs text-blue-900 dark:text-blue-200 flex items-center justify-between gap-2">
          <span>{stageMessage}</span>
          {lastResult && (
            <span className="font-mono font-bold shrink-0">
              {lastResult.width}×{lastResult.height}px · {lastResult.optimizedSizeKb} KB WebP
            </span>
          )}
        </div>
      )}

      {errorText && (
        <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                1. Select Image Section
              </label>
              <select
                value={selectedSlot}
                onChange={(e) => setSelectedSlot(e.target.value as TargetSlotId)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {TARGET_SLOTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <Maximize2 className="w-3 h-3 inline mr-1" />
                Display Mode
              </label>
              <select
                value={displayMode}
                onChange={(e) => setDisplayMode(e.target.value as ImageDisplayMode)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <option value="contain">Full Image / Contain (No Crop)</option>
                <option value="cover">Cover (Fill Frame)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <Move className="w-3 h-3 inline mr-1" />
                Image Position
              </label>
              <select
                value={imagePosition}
                onChange={(e) => setImagePosition(e.target.value as ImagePosition)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <option value="center">Center</option>
                <option value="top">Top</option>
                <option value="bottom">Bottom</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <div className="px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 text-[11px] font-semibold text-blue-900 dark:text-blue-200">
            {selectedSlotMeta.recommendedSize} · JPG, PNG, WebP (Auto WebP)
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-950 dark:bg-amber-500 hover:bg-blue-900 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer shadow-xs">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{uploading ? 'Optimizing & Uploading...' : 'Upload & Replace Image (Auto WebP)'}</span>
              <input
                type="file"
                accept="image/*"
                disabled={uploading}
                onChange={handleUploadFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={handleDeleteOrReset}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete / Reset Image</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (currentUrl && !currentUrl.startsWith('data:')) {
                  const base = currentUrl.split('?')[0];
                  applySlotUrl(`${base}?v=${Date.now()}`);
                  onToast('Cache refreshed for selected image.');
                } else if (currentUrl) {
                  onToast('Image is stored directly in school_config database.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Cache Refresh</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{currentUrl ? 'Image ready & stored in school_config' : 'No image set'}</span>
            </span>
          </div>
        </div>

        {/* Live Responsive Preview Column */}
        <div className="lg:col-span-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden">
            <div className="px-3 py-2 border-b border-slate-800 flex items-center justify-between text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                Live Responsive Preview ({displayMode === 'contain' ? 'Full Image' : 'Cover'})
              </span>
              <span className="text-slate-400">Position: {imagePosition}</span>
            </div>
            <div className="h-48 w-full flex items-center justify-center bg-slate-900 p-2">
              <SafeImage
                src={currentUrl}
                alt="Admin Image Pipeline Preview"
                className={`w-full h-full ${objectFitClass} ${objectPosClass} rounded-lg`}
              />
            </div>
          </div>
        </div>
      </div>
        </>
      )}
    </section>
    </EditableSectionCard>
  );
};
