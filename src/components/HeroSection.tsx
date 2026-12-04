import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, PhoneCall, Sparkles, Lock } from 'lucide-react';
import { useSchoolConfig } from '../context/SchoolContext';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';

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
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const fallbackHeroUrl = '/assets/images/hero_campus_main.png';

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [slides.length]);

  // Preload slide background URLs so any broken URL gracefully falls back while fresh Supabase URLs load immediately
  useEffect(() => {
    let cancelled = false;
    slides.forEach((slide) => {
      const url = (slide.image || '').trim();
      if (!url) return;
      const probe = new Image();
      probe.onload = () => {
        if (!cancelled) {
          setFailedUrls((prev) => {
            if (!prev[url]) return prev;
            const next = { ...prev };
            delete next[url];
            return next;
          });
        }
      };
      probe.onerror = () => {
        if (!cancelled) {
          setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
        }
      };
      probe.src = url;
    });
    return () => {
      cancelled = true;
    };
  }, [slides]);

  const safeSlideIndex = slides.length > 0 ? currentSlide % slides.length : 0;
  const activeSlide = slides[safeSlideIndex] || slides[0];

  const handlePrevSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const toCssBgUrl = (rawUrl: string): string => {
    const cleaned = (rawUrl || '').trim() || fallbackHeroUrl;
    const resolved = failedUrls[cleaned] ? fallbackHeroUrl : cleaned;
    return `url("${resolved.replace(/"/g, '\\"')}")`;
  };

  const heroMinHeightClass = config.permissions.showAnnouncementBanner
    ? 'min-h-[calc(100vh-6.25rem)]'
    : 'min-h-[calc(100vh-4rem)]';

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
      {activeSlide && (
        <div
          className={`relative w-full ${heroMinHeightClass} flex items-center bg-slate-950 overflow-hidden`}
          style={{ width: '100%' }}
        >
          {/* Full-Bleed CSS Cover Background Layer across all carousel slides */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              zIndex: 0
            }}
          >
            {slides.map((slide, idx) => (
              <div
                key={`${slide.id}-${slide.image}`}
                className={`transition-opacity duration-700 ease-out pointer-events-none ${
                  idx === safeSlideIndex ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  backgroundImage: toCssBgUrl(slide.image),
                  backgroundSize: 'cover',
                  backgroundPosition: 'center center',
                  backgroundRepeat: 'no-repeat',
                  backgroundAttachment: 'scroll'
                }}
              />
            ))}

            {/* Balanced Translucent Gradient Overlays for Crisp Text Readability */}
            <div
              className="pointer-events-none bg-gradient-to-r from-slate-950/75 via-slate-950/45 to-slate-950/25"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
            />
            <div
              className="pointer-events-none bg-gradient-to-t from-slate-950/80 via-slate-950/15 to-slate-950/35"
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }}
            />
          </div>

          {/* Foreground Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left 8 Columns: Headline, Tagline, CTAs */}
              <div className="lg:col-span-8 space-y-5 sm:space-y-6 min-w-0">
                {/* Official Crest & Metadata Kicker */}
                <div className="flex items-center gap-3.5 text-xs sm:text-sm font-medium text-amber-400 tracking-wide min-w-0">
                  <div className="relative shrink-0">
                    <span
                      aria-hidden="true"
                      className="absolute -inset-1 rounded-full border border-dashed border-amber-400/60 animate-crest-halo"
                    />
                    <div className="relative w-14 h-14 sm:w-[68px] sm:h-[68px] rounded-full bg-white border-2 border-amber-400 shadow-md overflow-hidden animate-logo-zoom-pulse">
                      <img
                        src={logoSrc}
                        alt={`${config.name} Crest`}
                        className="w-full h-full rounded-full object-contain crisp-logo"
                      />
                    </div>
                  </div>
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
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-amber-300 border border-amber-400/45 font-semibold text-sm sm:text-base shadow-sm backdrop-blur-xs transition-all"
                    >
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>Admissions Closed · View Info</span>
                    </a>
                  )}

                  <div className="flex items-center gap-2.5 sm:gap-3.5">
                    <a
                      href="#contact"
                      className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 sm:py-3.5 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 font-semibold text-xs sm:text-base backdrop-blur-xs transition-all"
                    >
                      <PhoneCall className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Contact Us</span>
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
                        <span>Next Ad Popup</span>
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
