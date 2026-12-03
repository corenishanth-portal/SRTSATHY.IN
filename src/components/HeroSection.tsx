import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, PhoneCall, Sparkles, Eye } from 'lucide-react';
import { useSchoolConfig } from '../context/SchoolContext';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  onApplyForAdmission?: () => void;
  onOpenLogoShowcase?: () => void;
  onOpenAdPopup?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onApplyForAdmission,
  onOpenLogoShowcase,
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

  const activeSlide = slides[currentSlide] || slides[0];

  const handlePrevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const logoSrc = config.logo || DEFAULT_SCHOOL_LOGO;

  return (
    <section id="hero" className="relative w-full max-w-[100vw] bg-slate-950 text-white overflow-hidden">
      {/* Scrolling Announcements Bar */}
      {config.permissions.showAnnouncementBanner && (
        <div className="bg-blue-950 text-slate-100 border-b border-blue-900/70">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2 flex items-center gap-2.5 sm:gap-3 overflow-hidden">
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
                {[...config.announcementsTicker, ...config.announcementsTicker].map((item, idx) => (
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
      {activeSlide && (
        <div className="relative min-h-[520px] sm:min-h-[600px] lg:min-h-[660px] flex items-center">
          {/* Background Image Layer */}
          <div className="absolute inset-0 z-0">
            <SafeImage
              key={activeSlide.id}
              src={activeSlide.image}
              alt={activeSlide.title}
              className="w-full h-full object-cover object-center transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/35 to-transparent" />
          </div>

          {/* Foreground Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left 8 Columns: Headline, Tagline, CTAs */}
              <div className="lg:col-span-8 space-y-5 sm:space-y-6 min-w-0">
                {/* Official Crest & Metadata Kicker */}
                <div className="flex items-center gap-3 text-xs sm:text-sm font-medium text-amber-400 tracking-wide min-w-0">
                  <button
                    type="button"
                    onClick={onOpenLogoShowcase}
                    title="Click to open Full Animated School Crest Showcase"
                    className="relative group shrink-0 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -inset-1 rounded-full border border-dashed border-amber-400/60 animate-crest-halo"
                    />
                    <img
                      src={logoSrc}
                      alt={`${config.name} Crest`}
                      className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain bg-white p-0.5 border-2 border-amber-400 shadow-md contrast-110 saturate-110 group-hover:scale-105 transition-transform animate-logo-zoom-pulse"
                    />
                  </button>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 break-words">
                    <span>{activeSlide.subtitle}</span>
                    <span aria-hidden="true" className="hidden sm:inline">·</span>
                    <span className="text-slate-300 text-xs sm:text-sm">{config.affiliationCode}</span>
                  </div>
                </div>

                {/* Dominant Hero Headline */}
                <h1
                  className="font-display font-bold text-white tracking-tight leading-[1.15] break-words"
                  style={{ fontSize: 'clamp(1.65rem, 4.2vw, 3.6rem)' }}
                >
                  {activeSlide.title}
                </h1>

                {/* Tagline & Description */}
                <p className="text-sm sm:text-base lg:text-lg text-slate-200 leading-relaxed max-w-2xl break-words">
                  {activeSlide.description}
                </p>

                {/* Primary & Secondary Call-To-Action Buttons */}
                <div className="pt-1 sm:pt-2 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5">
                  {onApplyForAdmission && config.permissions.admissionsOpen ? (
                    <button
                      type="button"
                      onClick={onApplyForAdmission}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm sm:text-base shadow-sm transition-all cursor-pointer"
                    >
                      <span>Apply for Admission</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <a
                      href="#admissions"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm sm:text-base shadow-sm transition-all"
                    >
                      <span>Apply for Admission</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </a>
                  )}

                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3.5">
                    <a
                      href="#contact"
                      className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-base backdrop-blur-xs transition-all"
                    >
                      <PhoneCall className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Contact Us</span>
                    </a>

                    {onOpenLogoShowcase && (
                      <button
                        type="button"
                        onClick={onOpenLogoShowcase}
                        className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-3 sm:py-3.5 rounded-lg bg-blue-950/80 hover:bg-blue-900/90 text-amber-300 border border-amber-400/35 font-semibold text-xs sm:text-sm backdrop-blur-xs transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>Logo View</span>
                      </button>
                    )}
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
                          aria-selected={currentSlide === idx}
                          aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                          onClick={() => setCurrentSlide(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            currentSlide === idx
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
                  <button
                    type="button"
                    onClick={onOpenLogoShowcase}
                    aria-label="Inspect Animated School Crest"
                    className="relative group my-2 cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -inset-3.5 rounded-full border-2 border-dashed border-amber-400/50 animate-crest-halo"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute -inset-2 rounded-full border border-amber-300/30 animate-crest-halo-reverse"
                    />
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white p-0.5 border-2 border-amber-400 shadow-xl animate-logo-zoom-pulse group-hover:scale-105 transition-transform flex items-center justify-center overflow-hidden">
                      <img
                        src={logoSrc}
                        alt={`${config.name} Animated Official Logo`}
                        className="w-full h-full rounded-full object-contain contrast-110 saturate-110 scale-105"
                      />
                    </div>
                  </button>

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

                  <div className="w-full pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
                    {onOpenLogoShowcase && (
                      <button
                        type="button"
                        onClick={onOpenLogoShowcase}
                        className="py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">3D Logo View</span>
                      </button>
                    )}
                    {onOpenAdPopup && (
                      <button
                        type="button"
                        onClick={onOpenAdPopup}
                        className="py-2 px-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold text-amber-300 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span className="truncate">Next Ad Popup</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
