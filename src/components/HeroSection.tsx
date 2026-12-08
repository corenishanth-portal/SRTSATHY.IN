import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  PhoneCall,
  Lock,
  Stethoscope,
  Cpu,
  Award
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import type { AlumniProfile } from '../data/schoolData';
import { HeroSlideBackground } from './HeroSlideBackground';
import { resolveHeroVisualSettings } from '../utils/heroSettings';

interface HeroSectionProps {
  onApplyForAdmission?: () => void;
  onOpenAlumniPage?: () => void;
}

function getHeroShowcaseItems(items: AlumniProfile[] | undefined): AlumniProfile[] {
  const list = Array.isArray(items) ? items : [];
  const prioritized = list.filter((item) => item.topPriority);
  return (prioritized.length > 0 ? prioritized : list).slice(0, 2);
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onApplyForAdmission,
  onOpenAlumniPage
}) => {
  const { config } = useSchoolConfig();
  const slides = config.heroSlides;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [alumniSlideIndex, setAlumniSlideIndex] = useState<0 | 1>(0);
  const [alumniHovered, setAlumniHovered] = useState(false);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 10000);
    return () => clearInterval(timer);
  }, [slides.length]);

  useEffect(() => {
    if (alumniHovered) return;
    const timer = setInterval(() => {
      setAlumniSlideIndex((prev) => (prev === 0 ? 1 : 0));
    }, 4500);
    return () => clearInterval(timer);
  }, [alumniHovered]);

  const safeSlideIndex = slides.length > 0 ? currentSlide % slides.length : 0;
  const activeSlide = slides[safeSlideIndex] || slides[0];
  const activeVisual = resolveHeroVisualSettings(activeSlide);

  const doctorsShowcase = getHeroShowcaseItems(config.alumniDoctors);
  const engineersShowcase = getHeroShowcaseItems(config.alumniEngineers);

  const handlePrevSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNextSlide = () => {
    if (slides.length <= 1) return;
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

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

              {/* Right 4 Columns: Animated 2-Slide Alumni Showcase Grid (Doctors & Engineers of SRT) */}
              <div className="lg:col-span-4 lg:pr-4 flex flex-col items-center min-w-0">
                <div
                  onMouseEnter={() => setAlumniHovered(true)}
                  onMouseLeave={() => setAlumniHovered(false)}
                  className="w-full max-w-md rounded-3xl bg-slate-900/85 backdrop-blur-md border border-amber-400/40 shadow-[0_20px_50px_rgba(2,6,23,0.65)] overflow-hidden flex flex-col"
                >
                  {/* Top Slide Switcher Header */}
                  <div className="px-4 py-3 bg-gradient-to-r from-blue-950/90 via-slate-900 to-blue-950/90 border-b border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setAlumniSlideIndex(0)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                          alumniSlideIndex === 0
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        <Stethoscope className="w-3.5 h-3.5 shrink-0" />
                        <span>Doctors of SRT</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAlumniSlideIndex(1)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                          alumniSlideIndex === 1
                            ? 'bg-amber-500 text-slate-950 shadow-sm'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span>Engineers of SRT</span>
                      </button>
                    </div>
                  </div>

                  {/* Animated 2-Slide Viewport */}
                  <div className="relative overflow-hidden">
                    <div
                      className="flex transition-transform duration-700 ease-out"
                      style={{ transform: `translateX(-${alumniSlideIndex * 100}%)` }}
                    >
                      {[
                        {
                          key: 'doctors',
                          heading: 'Doctors of SRT',
                          badgeText: 'Medical Merit Alumni',
                          icon: Stethoscope,
                          accentClass: 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15',
                          items: doctorsShowcase
                        },
                        {
                          key: 'engineers',
                          heading: 'Engineers of SRT',
                          badgeText: 'Top Tech & Engineering Alumni',
                          icon: Cpu,
                          accentClass: 'text-amber-300 border-amber-400/40 bg-amber-500/15',
                          items: engineersShowcase
                        }
                      ].map((slideGroup) => {
                        const GroupIcon = slideGroup.icon;
                        return (
                          <div
                            key={slideGroup.key}
                            className="w-full shrink-0 p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                                  <GroupIcon className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <div className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
                                    {slideGroup.heading}
                                  </div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {slideGroup.badgeText}
                                  </div>
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-[10px] font-bold text-amber-300 shrink-0">
                                Pride of SRT
                              </span>
                            </div>

                            {slideGroup.items.length === 0 ? (
                              <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 text-center text-xs text-slate-300">
                                Add alumni profiles in Admin &rarr; Alumni &amp; Toppers to showcase them here.
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {slideGroup.items.map((person) => {
                                  const initials = person.name
                                    .replace(/^(Dr\.|Er\.)\s+/i, '')
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((p) => p[0] || '')
                                    .join('')
                                    .toUpperCase();

                                  return (
                                    <div
                                      key={person.id}
                                      className="p-3 rounded-2xl bg-slate-950/75 border border-white/10 hover:border-amber-400/45 transition-all flex items-start gap-3 text-left"
                                    >
                                      {person.photo ? (
                                        <img
                                          src={person.photo}
                                          alt={`${person.name} – SRT Universal School Alumni`}
                                          className="w-14 h-14 rounded-xl object-cover border-2 border-amber-400/80 shrink-0 bg-slate-800"
                                        />
                                      ) : (
                                        <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-900 to-slate-900 border-2 border-amber-400/70 text-amber-300 font-display font-bold text-sm flex items-center justify-center shrink-0">
                                          {initials}
                                        </div>
                                      )}

                                      <div className="min-w-0 flex-1 space-y-1">
                                        <div className="flex flex-wrap items-center justify-between gap-1">
                                          <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                                            {person.name}
                                          </div>
                                          {person.topPriority && (
                                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[9px] font-bold text-amber-300 uppercase tracking-wider shrink-0">
                                              <Award className="w-2.5 h-2.5" />
                                              Top Priority
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] font-semibold text-amber-300 leading-snug line-clamp-1">
                                          {person.degreeAndCollege}
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          <span
                                            className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${slideGroup.accentClass}`}
                                          >
                                            {person.marks}
                                          </span>
                                          {person.passingYear && (
                                            <span className="text-[10px] text-slate-400">
                                              Batch {person.passingYear}
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                                          {person.description}
                                        </p>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Dots + View More CTA Button */}
                  <div className="px-4 pb-4 pt-2 border-t border-white/10 bg-slate-950/50 space-y-2.5">
                    <div className="flex items-center justify-center gap-2">
                      {[0, 1].map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAlumniSlideIndex(idx as 0 | 1)}
                          aria-label={idx === 0 ? 'Show Doctors of SRT slide' : 'Show Engineers of SRT slide'}
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            alumniSlideIndex === idx
                              ? 'w-7 bg-amber-400'
                              : 'w-2 bg-white/30 hover:bg-white/60'
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={onOpenAlumniPage}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <span>View More · Alumni of SRTians &amp; Toppers</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>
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
