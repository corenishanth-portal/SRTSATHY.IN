import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, PhoneCall, Sparkles, Lock } from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';
import { HeroSlideBackground } from './HeroSlideBackground';
import { resolveHeroVisualSettings } from '../utils/heroSettings';

interface HeroSectionProps {
  onApplyForAdmission?: () => void;
  onOpenAdPopup?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onApplyForAdmission,
  onOpenAdPopup
}) => {
  const { config } = useSchoolConfig();
  const slides = config.heroSlides;
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const safeSlideIndex = slides.length > 0 ? currentSlide % slides.length : 0;
  const activeSlide = slides[safeSlideIndex] || slides[0];
  const activeVisual = resolveHeroVisualSettings(activeSlide);

  const handlePrevSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;
  const displayAnnouncements = config.permissions.admissionsOpen
    ? config.announcementsTicker
    : config.announcementsTicker.map((item) =>
        item
          .replace(/\bAdmissions Open for Academic Year\b/gi, 'Admissions Closed for Academic Year')
          .replace(/\bAdmissions Open\b/gi, 'Admissions Closed')
      );

  return (
    <section id="hero" className="relative w-full max-w-[100vw] bg-slate-950 text-white overflow-hidden">
      {/* Scrolling Announcements Bar */}
      {config.permissions.showAnnouncementBanner && (
        <div className="bg-blue-950 text-slate-100 border-b border-blue-900/70">
          <div className="w-full px-4 sm:px-6 lg:px-10 py-2 flex items-center gap-2.5 sm:gap-3 overflow-hidden">
            <span
              className={`text-[11px] sm:text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 ${
                config.permissions.admissionsOpen ? 'text-amber-400' : 'text-red-300'
              }`}
            >
              {config.permissions.admissionsOpen
                ? `Admissions Open ${config.academicYear}:`
                : `Admissions Closed (${config.academicYear}):`}
            </span>
            <div className="overflow-hidden relative flex-1 min-w-0">
              <div className="animate-marquee flex items-center gap-8 text-xs text-slate-200 whitespace-nowrap">
                {[...displayAnnouncements, ...displayAnnouncements].map((item, idx) => (
                  <span key={idx} className="inline-flex items-center gap-8">
                    <span>{item}</span>
                    <span aria-hidden="true" className="text-amber-400/70">
                      ·
                    </span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Hero Slideshow Area */}
      {/* Main Hero Slideshow Area: min-h-screen on desktop, aspect/content safe non-cropping height on mobile */}
      {activeSlide && (
        <div
          className="relative w-full min-h-[340px] sm:min-h-[500px] lg:min-h-screen flex items-center overflow-hidden"
          style={{ width: '100%', backgroundColor: activeVisual.bgColor }}
        >
          {/* Configurable Background Layer driven by Admin Fit Mode, Focus Position, Bg Color, & Overlay */}
          <div
            aria-hidden="true"
            className="absolute inset-0 w-full h-full z-0 pointer-events-none"
          >
            {slides.map((slide, idx) => (
              <div
                key={`${slide.id}-${slide.image_url ?? slide.image}`}
                className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-out ${
                  idx === safeSlideIndex ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <HeroSlideBackground slide={slide} priority={idx === safeSlideIndex} />
              </div>
            ))}
          </div>

          {/* Foreground Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 sm:py-14 lg:py-16 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left 8 Columns: Grand Headline, Trust Highlights, CTAs */}
              <div className="lg:col-span-8 space-y-5 sm:space-y-6 min-w-0">
                {/* Grand Subtitle Pill Badge (No Duplicate Crest) */}
                <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm font-semibold tracking-wide min-w-0">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 shadow-sm backdrop-blur-xs">
                    <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
                    <span>{activeSlide.subtitle}</span>
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-200 text-xs sm:text-sm backdrop-blur-xs">
                    {config.affiliationCode}
                  </span>
                </div>

                {/* Dominant Grand Hero Headline */}
                <h1
                  className="font-display font-extrabold text-white tracking-tight leading-[1.1] drop-shadow-md break-words"
                  style={{ fontSize: 'clamp(1.95rem, 4.7vw, 4rem)' }}
                >
                  {activeSlide.title}
                </h1>

                {/* Tagline & Description */}
                <p className="text-sm sm:text-base lg:text-lg text-slate-100/95 leading-relaxed max-w-2xl break-words">
                  {activeSlide.description}
                </p>

                {/* Quick Trust Highlights */}
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-amber-400/30 text-amber-300 font-semibold backdrop-blur-xs">
                    Est. {config.establishedYear || '1999'} · 27+ Years Excellence
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-white/15 text-slate-100 font-semibold backdrop-blur-xs">
                    100% Board Results
                  </span>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-white/15 text-slate-100 font-semibold backdrop-blur-xs">
                    26:1 Student-Teacher Ratio
                  </span>
                </div>

                {/* Primary & Secondary Call-To-Action Buttons */}
                <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
                  {onApplyForAdmission && config.permissions.admissionsOpen ? (
                    <button
                      type="button"
                      onClick={onApplyForAdmission}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold text-sm sm:text-base shadow-[0_0_28px_rgba(245,158,11,0.45)] hover:shadow-[0_0_36px_rgba(245,158,11,0.65)] transition-all cursor-pointer"
                    >
                      <span className="px-2 py-0.5 rounded-full bg-slate-950 text-amber-400 text-[10px] font-extrabold uppercase tracking-wider">
                        Open
                      </span>
                      <span>{config.buttonLabels?.heroApply || 'Apply for Admission'}</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <a
                      href="#admissions"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-amber-300 border border-amber-400/45 font-semibold text-sm sm:text-base shadow-sm backdrop-blur-xs transition-all"
                    >
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        {config.buttonLabels?.heroAdmissionsClosed || 'Admissions Closed · View Info'}
                      </span>
                    </a>
                  )}

                  <div className="flex items-center gap-2.5 sm:gap-3.5">
                    <a
                      href="#contact"
                      className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-base backdrop-blur-xs transition-all"
                    >
                      <PhoneCall className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{config.buttonLabels?.heroContactUs || 'Contact Us'}</span>
                    </a>
                  </div>
                </div>

                {/* Slide Proof Footnote & Controls */}
                <div className="pt-5 sm:pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="text-xs sm:text-sm text-slate-300 break-words min-w-0">
                    <span className="font-semibold text-amber-400">Campus Highlight:</span>{' '}
                    <span>{activeSlide.highlightMetric}</span>
                  </div>

                  {/* Slideshow Controls */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero Slides">
                      {slides.map((slide, idx) => (
                        <button
                          key={slide.id}
                          type="button"
                          role="tab"
                          aria-selected={safeSlideIndex === idx}
                          aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                          onClick={() => setCurrentSlide(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            safeSlideIndex === idx
                              ? 'w-7 bg-amber-400'
                              : 'w-2 bg-white/40 hover:bg-white/70'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevSlide}
                        aria-label="Previous campus slide"
                        className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextSlide}
                        aria-label="Next campus slide"
                        className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right 4 Columns: Animated School Logo Crest Showcase Card */}
              <div className="lg:col-span-4 lg:pr-12 flex flex-col items-center min-w-0">
                <div className="w-full max-w-sm p-5 sm:p-6 rounded-3xl bg-slate-900/80 backdrop-blur-md border border-amber-400/35 shadow-2xl flex flex-col items-center text-center space-y-4 sm:space-y-5 overflow-hidden">
                  <div className="relative my-2">
                    <span
                      aria-hidden="true"
                      className="absolute -inset-3.5 rounded-full border-2 border-dashed border-amber-400/50 animate-crest-halo"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -inset-2 rounded-full border border-amber-300/30 animate-crest-halo-reverse"
                    />
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white p-0.5 border-2 border-amber-400 shadow-xl animate-logo-zoom-pulse flex items-center justify-center overflow-hidden">
                      <img
                        src={logoSrc}
                        alt={`${config.name} Animated Official Logo`}
                        className="w-full h-full rounded-full object-contain crisp-logo"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 min-w-0 w-full">
                    <div className="text-[11px] font-semibold uppercase tracking-widest text-amber-400 break-words">
                      Est. {config.establishedYear || '1999'} · UDISE: {config.udiseCode || '33101601003'}
                    </div>
                    <div className="font-display text-sm sm:text-base font-bold text-white leading-snug break-words">
                      {config.officialRegisteredName || config.name}
                    </div>
                    <p className="text-xs text-slate-300 break-words">
                      Sathyamangalam, Erode District · Day &amp; Residential School
                    </p>
                  </div>

                  {onOpenAdPopup && (
                    <div className="w-full pt-2 border-t border-white/10">
                      <button
                        type="button"
                        onClick={onOpenAdPopup}
                        className="w-full py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-300 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{config.buttonLabels?.heroNextAd || 'Next Ad Popup'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
