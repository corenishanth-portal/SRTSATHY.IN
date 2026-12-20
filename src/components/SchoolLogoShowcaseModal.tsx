import React, { useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  Award,
  ZoomIn,
  ZoomOut,
  MapPin,
  Phone,
  ArrowRight
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';

interface SchoolLogoShowcaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyForAdmission?: () => void;
}

type LogoAnimationMode = 'royal-halo' | 'floating-crest' | 'classic-still';

export const SchoolLogoShowcaseModal: React.FC<SchoolLogoShowcaseModalProps> = ({
  isOpen,
  onClose,
  onApplyForAdmission
}) => {
  const { config } = useSchoolConfig();
  const [animMode, setAnimMode] = useState<LogoAnimationMode>('royal-halo');
  const [zoomed, setZoomed] = useState(false);

  if (!isOpen) return null;

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${config.name} Official Animated School Crest Showcase`}
      className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-lg flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
    >
      <div className="relative max-w-3xl w-full max-h-[92dvh] flex flex-col rounded-2xl sm:rounded-3xl bg-gradient-to-b from-slate-900 via-blue-950/90 to-slate-950 text-white border-2 border-amber-400/40 shadow-2xl overflow-hidden animate-popup-spring my-auto">
        {/* Top Header (Sticky on Phone Screens) */}
        <div className="sticky top-0 z-20 px-4 sm:px-6 py-3 sm:py-4 bg-slate-900/95 backdrop-blur-md border-b border-white/10 flex items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-amber-400 text-xs sm:text-sm font-semibold min-w-0 flex-1">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="truncate">Official Emblem &amp; Animated Crest Showcase</span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{zoomed ? 'Standard Size' : 'Zoom Emblem'}</span>
              <span className="sm:hidden">{zoomed ? 'Normal' : 'Zoom'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close school logo showcase"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white/10 hover:bg-red-600 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Centerpiece Animated Logo Stage (Scrollable on Small Phones) */}
        <div className="p-4 sm:p-10 flex-1 overflow-y-auto flex flex-col items-center text-center space-y-5 sm:space-y-7 relative overflow-x-hidden">
          {/* Ambient radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 sm:w-80 h-64 sm:h-80 rounded-full bg-amber-500/15 blur-3xl"
          />

          {/* Multi-Ring Animated Crest Medallion */}
          <div className="relative flex items-center justify-center py-3 sm:py-4">
            {/* Outer Counter-Rotating Dashed Halo */}
            {animMode === 'royal-halo' && (
              <>
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 sm:-inset-6 rounded-full border-2 border-dashed border-amber-400/45 animate-crest-halo"
                />
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 sm:-inset-3 rounded-full border border-amber-300/35 animate-crest-halo-reverse"
                />
              </>
            )}

            {/* Main Emblem Container */}
            <div
              className={`relative rounded-full bg-white p-1.5 sm:p-2 border-4 border-amber-400 shadow-2xl transition-all duration-500 overflow-hidden ${
                animMode !== 'classic-still' ? 'animate-logo-zoom-pulse' : ''
              }`}
            >
              <img
                src={logoSrc}
                alt={`${config.name} Official School Crest`}
                className={`rounded-full object-contain crisp-logo select-none transition-all duration-500 ${
                  zoomed ? 'w-48 h-48 sm:w-64 sm:h-64' : 'w-36 h-36 sm:w-52 sm:h-52'
                }`}
              />
            </div>
          </div>

          {/* Animation Style Switcher */}
          <div
            role="group"
            aria-label="Logo Animation Style"
            className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-xl bg-slate-950/80 border border-white/15 max-w-full"
          >
            {(
              [
                { id: 'royal-halo', label: 'Royal Golden Halo + Float' },
                { id: 'floating-crest', label: 'Gentle Floating Glow' },
                { id: 'classic-still', label: 'Classic Still Crest' }
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setAnimMode(mode.id)}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                  animMode === mode.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          {/* School Identity & Official Registration Credentials */}
          <div className="max-w-2xl space-y-2 min-w-0">
            <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-amber-400 break-words">
              Established {config.establishedYear || '1999'} · Golden Jubilee Year of SRT Bus Transport
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-white tracking-tight break-words">
              {config.officialRegisteredName || config.name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed break-words">
              {config.tagline}. A private, co-educational day-cum-residential school in Sathyamangalam, Erode District, Tamil Nadu offering {config.classesOffered} in {config.boardAndMedium}.
            </p>
          </div>

          {/* Key Official Credentials Grid */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-left">
            <div className="p-3 sm:p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>UDISE &amp; Board</span>
              </div>
              <div className="text-xs text-white font-semibold break-words">
                UDISE Code: {config.udiseCode || '33101601003'}
              </div>
              <div className="text-[11px] text-slate-300 break-words">
                {config.boardAndMedium || 'TN State Board (Matriculation)'}
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
                <Award className="w-4 h-4 shrink-0" />
                <span>Grades &amp; Faculty Ratio</span>
              </div>
              <div className="text-xs text-white font-semibold break-words">
                {config.classesOffered || 'Pre-KG up to Class 12'}
              </div>
              <div className="text-[11px] text-slate-300">
                {config.studentTeacherRatio || 'Approx. 25:1 (~577 Students, 22 Teachers)'}
              </div>
            </div>

            <div className="p-3 sm:p-3.5 rounded-xl bg-white/5 border border-white/10 space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
                <MapPin className="w-4 h-4 shrink-0" />
                <span>SRT Gardens Campus</span>
              </div>
              <div className="text-xs text-white font-semibold break-words">
                SH-15, Mettupalayam Road
              </div>
              <div className="text-[11px] text-slate-300 flex items-center gap-1">
                <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>{config.contact.phonePrimary}</span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-1 w-full sm:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
            {onApplyForAdmission && config.permissions.admissionsOpen && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onApplyForAdmission();
                }}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <span>Apply for Admission ({config.academicYear})</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
            >
              Return to Website
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
