import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Check,
  Loader2,
  Move,
  Crop,
  AlertCircle
} from 'lucide-react';
import {
  computeCropBounds,
  renderCroppedWebPFile,
  type CropPreset
} from '../utils/imageCropper';

interface FixedAspectCropModalProps {
  file: File;
  preset: CropPreset;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

/**
 * Fixed Aspect Ratio Image Cropper Modal:
 * Opens automatically after Admin picks an image, locks the frame to the exact
 * aspect ratio of that target slot on the live website, lets the Admin pan/zoom/rotate
 * with live placement preview, and exports a crisp pixel-exact WebP file.
 */
export const FixedAspectCropModal: React.FC<FixedAspectCropModalProps> = ({
  file,
  preset,
  onCancel,
  onConfirm
}) => {
  const [objectUrl, setObjectUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cropBoxRef = useRef<HTMLDivElement | null>(null);
  const imgElementRef = useRef<HTMLImageElement | null>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({ w: 480, h: 270 });
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; startX: number; startY: number } | null>(
    null
  );

  // Create & revoke object URL cleanly
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // Escape key cancels cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel, exporting]);

  // Measure actual crop viewport dimensions via ResizeObserver (no layout thrashing)
  useEffect(() => {
    const el = cropBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setBoxSize({ w: rect.width, h: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [preset.aspectRatio]);

  const { baseScale, maxOffsetX, maxOffsetY } = computeCropBounds(
    naturalSize.w || 1,
    naturalSize.h || 1,
    boxSize.w,
    boxSize.h,
    zoom,
    rotation
  );

  const clampOffset = useCallback(
    (x: number, y: number) => ({
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, y))
    }),
    [maxOffsetX, maxOffsetY]
  );

  // Keep pan offset within valid bounds whenever zoom/rotation/resize changes
  useEffect(() => {
    setOffset((prev) => clampOffset(prev.x, prev.y));
  }, [clampOffset]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exporting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: offset.x,
      startY: offset.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(clampOffset(dragStartRef.current.startX + dx, dragStartRef.current.startY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleReset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  const handleConfirmCrop = async () => {
    const imgEl = imgElementRef.current;
    if (!imgEl || naturalSize.w <= 0 || naturalSize.h <= 0) {
      setErrorMsg('Image is still loading. Please wait a moment and try again.');
      return;
    }

    setExporting(true);
    setErrorMsg(null);
    try {
      const cropped = await renderCroppedWebPFile(imgEl, file.name, preset, {
        naturalWidth: naturalSize.w,
        naturalHeight: naturalSize.h,
        boxWidth: boxSize.w,
        boxHeight: boxSize.h,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
        rotation
      });
      onConfirm(cropped);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to crop image.');
      setExporting(false);
    }
  };

  // GPU-accelerated preview transform shared by crop box and placement card
  const imgDisplayW = (naturalSize.w || 1) * baseScale;
  const imgDisplayH = (naturalSize.h || 1) * baseScale;
  const clamped = clampOffset(offset.x, offset.y);
  const transformCss = `translate3d(${clamped.x}px, ${clamped.y}px, 0) scale(${zoom}) rotate(${rotation}deg)`;

  // Keep crop box bounded cleanly inside viewport regardless of tall/wide ratio
  const maxWidthClass =
    preset.aspectRatio < 1 ? 'max-w-[300px] sm:max-w-[340px]' : 'max-w-[540px]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Fixed Aspect Ratio Image Cropper – ${preset.title}`}
      className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
    >
      <div className="relative w-full max-w-4xl max-h-[94dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 text-white flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Crop className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold truncate">
                Fixed Aspect Ratio Image Cropper
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {preset.title} · Locked {preset.aspectLabel} ({preset.outputWidth}×{preset.outputHeight}px)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            aria-label="Close cropper"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left: Interactive Fixed Ratio Cropper */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Move className="w-3.5 h-3.5 text-amber-500" />
                  Drag image to position inside fixed {preset.aspectLabel} frame
                </span>
                {naturalSize.w > 0 && (
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Source: {naturalSize.w}×{naturalSize.h}
                  </span>
                )}
              </div>

              <div className="p-3 sm:p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                <div
                  ref={cropBoxRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  style={{ aspectRatio: String(preset.aspectRatio) }}
                  className={`relative w-full ${maxWidthClass} overflow-hidden bg-slate-900 border-2 border-amber-400 shadow-lg touch-none select-none ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  } ${preset.previewShape === 'circle' ? 'rounded-full' : 'rounded-lg'}`}
                >
                  {objectUrl && (
                    <img
                      ref={imgElementRef}
                      src={objectUrl}
                      alt="Crop target"
                      draggable={false}
                      onLoad={(e) => {
                        const t = e.currentTarget;
                        setNaturalSize({ w: t.naturalWidth, h: t.naturalHeight });
                      }}
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: '50%',
                        width: `${imgDisplayW}px`,
                        height: `${imgDisplayH}px`,
                        maxWidth: 'none',
                        maxHeight: 'none',
                        marginLeft: `${-imgDisplayW / 2}px`,
                        marginTop: `${-imgDisplayH / 2}px`,
                        transform: transformCss,
                        transformOrigin: 'center center'
                      }}
                    />
                  )}

                  {/* Rule-of-Thirds Overlay Grid */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3"
                  >
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-r border-b border-white/20" />
                    <div className="border-b border-white/20" />
                    <div className="border-r border-white/20" />
                    <div className="border-r border-white/20" />
                    <div />
                  </div>
                </div>
              </div>

              {/* Zoom + Rotate + Reset Controls */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() => setZoom((z) => Math.max(1, Math.round((z - 0.15) * 100) / 100))}
                    className="w-11 h-11 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <input
                    type="range"
                    aria-label="Zoom level"
                    min={1}
                    max={3}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-amber-500 cursor-pointer"
                  />
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.15) * 100) / 100))}
                    className="w-11 h-11 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer shrink-0"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <span className="font-mono text-xs font-bold text-slate-700 dark:text-amber-400 w-10 text-right shrink-0">
                    {zoom.toFixed(1)}×
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setRotation((r) => (((r + 90) % 360) as 0 | 90 | 180 | 270))
                    }
                    className="h-11 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>Rotate</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="h-11 px-3 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>

              {/* Crop & Position 9-Point Quick Snap Controls */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Crop &amp; Position
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    X: {Math.round(clamped.x)}px · Y: {Math.round(clamped.y)}px · {zoom.toFixed(2)}× · {rotation}°
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1" role="group" aria-label="Quick Crop Position">
                  {(
                    [
                      { label: 'TL', px: 1, py: 1 },
                      { label: 'T', px: 0, py: 1 },
                      { label: 'TR', px: -1, py: 1 },
                      { label: 'L', px: 1, py: 0 },
                      { label: 'C', px: 0, py: 0 },
                      { label: 'R', px: -1, py: 0 },
                      { label: 'BL', px: 1, py: -1 },
                      { label: 'B', px: 0, py: -1 },
                      { label: 'BR', px: -1, py: -1 }
                    ] as const
                  ).map((pos) => (
                    <button
                      key={pos.label}
                      type="button"
                      onClick={() =>
                        setOffset({
                          x: pos.px * maxOffsetX,
                          y: pos.py * maxOffsetY
                        })
                      }
                      className="w-8 h-7 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-amber-500 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {pos.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Website Placement Summary & Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400">
                    Live Page Placement
                  </div>
                  <div className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {preset.placementLabel}
                  </div>
                </div>

                {/* Live Result Mirror matching exact aspect ratio (never distorted by fixed max-height) */}
                {(() => {
                  const previewWidth =
                    preset.previewShape === 'circle'
                      ? 140
                      : preset.aspectRatio < 1
                      ? 160
                      : 260;
                  const previewScale = previewWidth / Math.max(1, boxSize.w);
                  return (
                    <div className="p-3 rounded-xl bg-slate-900 flex items-center justify-center">
                      <div
                        style={{
                          aspectRatio: String(preset.aspectRatio),
                          width: `${previewWidth}px`
                        }}
                        className={`relative overflow-hidden bg-slate-950 border border-white/15 shrink-0 ${
                          preset.previewShape === 'circle'
                            ? 'rounded-full border-2 border-amber-400'
                            : 'rounded-lg'
                        }`}
                      >
                        {objectUrl && (
                          <img
                            src={objectUrl}
                            alt="Live placement preview"
                            style={{
                              position: 'absolute',
                              left: '50%',
                              top: '50%',
                              width: `${imgDisplayW}px`,
                              height: `${imgDisplayH}px`,
                              maxWidth: 'none',
                              maxHeight: 'none',
                              marginLeft: `${-imgDisplayW / 2}px`,
                              marginTop: `${-imgDisplayH / 2}px`,
                              transform: `${transformCss} scale(${previewScale})`,
                              transformOrigin: 'center center'
                            }}
                          />
                        )}
                      </div>
                    </div>
                  );
                })()}

                <dl className="grid grid-cols-2 gap-2 text-xs pt-1">
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <dt className="text-[10px] text-slate-500">Fixed Ratio</dt>
                    <dd className="font-bold text-slate-900 dark:text-white">{preset.aspectLabel}</dd>
                  </div>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <dt className="text-[10px] text-slate-500">Output Size</dt>
                    <dd className="font-mono font-bold text-slate-900 dark:text-white">
                      {preset.outputWidth}×{preset.outputHeight}
                    </dd>
                  </div>
                </dl>

                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {preset.recommendedHint}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            className="h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs sm:text-sm font-semibold hover:bg-slate-100 cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmCrop}
            disabled={exporting || naturalSize.w === 0}
            className="h-11 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Cropping &amp; Uploading...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Crop &amp; Upload</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
