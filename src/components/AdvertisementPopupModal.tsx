import React from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Phone,
  MapPin,
  Eye,
  Lock
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { DEFAULT_SCHOOL_LOGO, type AdvertisementItem } from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface AdvertisementPopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeAds: AdvertisementItem[];
  currentAdIndex: number;
  onSelectAdIndex: (index: number) => void;
  onApplyForAdmission?: () => void;
  onOpenAlumniPage?: () => void;
  onOpenEventGalleryPage?: (albumId: string) => void;
  onNavigateSection?: (sectionId: string) => void;
}

export const AdvertisementPopupModal: React.FC<AdvertisementPopupModalProps> = ({
  isOpen,
  onClose,
  activeAds,
  currentAdIndex,
  onSelectAdIndex,
  onApplyForAdmission,
  onOpenAlumniPage,
  onOpenEventGalleryPage,
  onNavigateSection
}) => {
  const { config } = useSchoolConfig();

  if (!isOpen || activeAds.length === 0) return null;

  const safeIndex = ((currentAdIndex % activeAds.length) + activeAds.length) % activeAds.length;
  const currentAd = activeAds[safeIndex] || activeAds[0];
  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  const handlePrevAd = () => {
    onSelectAdIndex((safeIndex - 1 + activeAds.length) % activeAds.length);
  };

  const handleNextAd = () => {
    onSelectAdIndex((safeIndex + 1) % activeAds.length);
  };

  const handleCtaAction = () => {
    onClose();
    if (currentAd.ctaTarget === 'apply-admission') {
      if (onApplyForAdmission && config.permissions.admissionsOpen) {
        onApplyForAdmission();
        return;
      }
      if (onNavigateSection) {
        onNavigateSection('admissions');
        return;
      }
    }
    if (currentAd.ctaTarget === 'alumni-toppers') {
      if (onOpenAlumniPage) {
        onOpenAlumniPage();
        return;
      }
    }
    if (currentAd.ctaTarget === 'event-gallery') {
      const firstAlbumId = config.eventGalleries?.[0]?.id;
      if (onOpenEventGalleryPage && firstAlbumId) {
        onOpenEventGalleryPage(firstAlbumId);
        return;
      }
    }
    const targetId =
      currentAd.ctaTarget === 'apply-admission' ? 'admissions' : currentAd.ctaTarget;
    if (onNavigateSection) {
      onNavigateSection(targetId);
      return;
    }
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Featured School Advertisement: ${currentAd.title}`}
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
    >
      <div className="relative max-w-3xl w-full max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-3xl bg-slate-900 text-white border-2 border-amber-500/40 shadow-2xl overflow-hidden animate-popup-spring my-auto">
        {/* Top Official Animated Crest & Rotation Status Header (Sticky so Close button is always reachable on phones) */}
        <div className="sticky top-0 z-20 px-3.5 sm:px-6 py-3 bg-gradient-to-r from-blue-950 via-slate-900 to-blue-950 border-b border-slate-800 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <div className="relative shrink-0">
              <span className="absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-500 via-yellow-300 to-amber-600 opacity-75 blur-xs" />
              <img
                src={logoSrc}
                alt={`${config.name} Official Crest`}
                className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white border-2 border-amber-400 shadow-md crisp-logo animate-logo-zoom-pulse"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-xs sm:text-base text-white truncate">
                  {config.name}
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] sm:text-[11px] font-semibold shrink-0">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>Ad {safeIndex + 1}/{activeAds.length}</span>
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {config.officialRegisteredName || 'SRT Universal Matriculation Higher Secondary School'} · UDISE: {config.udiseCode || '33101601003'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {activeAds.length > 1 && (
              <button
                type="button"
                onClick={handleNextAd}
                className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Next Ad</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close advertisement pop-up"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-200 hover:text-white border border-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Split Advertisement Content */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left Visual Banner (matches 3:2 cropped ratio cleanly with zero empty gaps) */}
          <div className="md:col-span-5 flex flex-col bg-slate-950">
            <div className="relative w-full aspect-[3/2] bg-slate-950 overflow-hidden shrink-0">
              <SafeImage
                key={currentAd.id}
                src={currentAd.image}
                alt={currentAd.title}
                className="w-full h-full object-contain object-center bg-slate-950"
              />
            </div>

            <div className="flex-1 p-3 sm:p-4 space-y-2 border-t border-slate-800 bg-slate-950 flex flex-col justify-center">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-amber-400/40 text-amber-300 text-[11px] font-semibold max-w-full">
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span className="truncate">
                  {!config.permissions.admissionsOpen && currentAd.ctaTarget === 'apply-admission'
                    ? `Admissions Closed (${config.academicYear})`
                    : currentAd.badgeText}
                </span>
              </div>
              <div className="space-y-0.5">
                <div className="text-[10px] sm:text-[11px] font-semibold text-amber-400">
                  Campus Highlight
                </div>
                <div className="text-xs font-medium text-white leading-snug break-words">
                  {currentAd.highlightText}
                </div>
              </div>
            </div>
          </div>

          {/* Right Copy & CTA Column */}
          <div className="md:col-span-7 p-4 sm:p-7 flex flex-col justify-between space-y-4 sm:space-y-5 bg-slate-900 min-w-0">
            <div className="space-y-2.5 sm:space-y-3 min-w-0">
              <div className="text-[11px] sm:text-xs font-semibold tracking-wider text-amber-400 uppercase break-words">
                {currentAd.subtitle}
              </div>

              <h2 className="font-display text-lg sm:text-2xl font-bold text-white leading-tight break-words">
                {currentAd.title}
              </h2>

              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
                {currentAd.description}
              </p>

              {/* Quick School Facts Strip */}
              <div className="pt-2 space-y-1.5 text-xs text-slate-300 border-t border-slate-800">
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="break-words">{config.contact.addressLine1}, Sathyamangalam</span>
                </div>
                <div className="flex items-start sm:items-center gap-2 min-w-0">
                  <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="break-words">
                    Admissions &amp; Office: {config.contact.phonePrimary} ({config.contact.workingHours})
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                {currentAd.ctaTarget === 'apply-admission' && !config.permissions.admissionsOpen ? (
                  <button
                    type="button"
                    onClick={handleCtaAction}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-400/40 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Admissions Closed · View Info</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCtaAction}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
                  >
                    <span>{currentAd.ctaText}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>

              {/* Bottom Ad Rotation Switcher Bar */}
              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-slate-400">
                <span>Rotates to a new ad on every page visit</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrevAd}
                    aria-label="Previous advertisement"
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <div className="flex items-center gap-1 px-1">
                    {activeAds.map((ad, idx) => (
                      <button
                        key={ad.id}
                        type="button"
                        onClick={() => onSelectAdIndex(idx)}
                        aria-label={`View advertisement ${idx + 1}`}
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          idx === safeIndex ? 'w-5 bg-amber-400' : 'w-2 bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextAd}
                    aria-label="Next advertisement"
                    className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
