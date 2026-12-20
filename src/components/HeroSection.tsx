import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  PhoneCall,
  Lock,
  Stethoscope,
  Cpu,
  Trophy
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import type { AlumniProfile, RecentYearTopper } from '../data/schoolData';
import { HeroSlideBackground } from './HeroSlideBackground';
import { resolveHeroVisualSettings } from '../utils/heroSettings';

interface HeroSectionProps {
  onApplyForAdmission?: () => void;
  onOpenAlumniPage?: () => void;
  onOpenEventGalleryPage?: (albumId: string) => void;
  onNavigateSection?: (sectionId: string) => void;
}

function getHeroShowcaseItems(items: AlumniProfile[] | undefined): AlumniProfile[] {
  const list = Array.isArray(items) ? items : [];
  const prioritized = list.filter((item) => item.topPriority);
  return (prioritized.length > 0 ? prioritized : list).slice(0, 5);
}

function getRecentToppersByClass(items: RecentYearTopper[] | undefined): {
  class12: RecentYearTopper[];
  class10: RecentYearTopper[];
} {
  const list = Array.isArray(items) ? items : [];
  const isClass10 = (g: string) => /(^|\b)(10|10th|x)(\b|$)/i.test(g) && !/xii/i.test(g);
  const isClass12 = (g: string) => /(12|12th|xii)/i.test(g);
  return {
    class12: list.filter((t) => isClass12(t.grade)).slice(0, 3),
    class10: list.filter((t) => isClass10(t.grade)).slice(0, 3)
  };
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onApplyForAdmission,
  onOpenAlumniPage,
  onOpenEventGalleryPage,
  onNavigateSection
}) => {
  const { config } = useSchoolConfig();
  const slides = config.heroSlides;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [alumniSlideIndex, setAlumniSlideIndex] = useState<0 | 1 | 2>(0);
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
      setAlumniSlideIndex((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, 4500);
    return () => clearInterval(timer);
  }, [alumniHovered]);

  const safeSlideIndex = slides.length > 0 ? currentSlide % slides.length : 0;
  const activeSlide = slides[safeSlideIndex] || slides[0];
  const activeVisual = resolveHeroVisualSettings(activeSlide);

  const doctorsShowcase = getHeroShowcaseItems(config.alumniDoctors);
  const engineersShowcase = getHeroShowcaseItems(config.alumniEngineers);
  const { class12: toppers12, class10: toppers10 } = getRecentToppersByClass(config.recentToppers);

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

  const bannerCfg = config.announcementBanner;
  const rawBannerText = config.permissions.admissionsOpen
    ? bannerCfg?.openLabel || `Admissions Open ${config.academicYear}:`
    : bannerCfg?.closedLabel || `Admissions Closed (${config.academicYear}):`;
  const bannerLabelText = rawBannerText.replace(/\{\{?\s*year\s*\}?\}/gi, config.academicYear);
  const bannerTarget = bannerCfg?.target || 'apply-admission';
  const bannerStyle = bannerCfg?.style || 'amber-text';

  const getBannerButtonClass = () => {
    switch (bannerStyle) {
      case 'amber-pill':
        return 'px-2.5 py-0.5 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold shadow-xs';
      case 'emerald-pill':
        return 'px-2.5 py-0.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-xs';
      case 'white-pill':
        return 'px-2.5 py-0.5 rounded-full bg-white hover:bg-slate-100 text-blue-950 font-bold shadow-xs';
      case 'red-pill':
        return 'px-2.5 py-0.5 rounded-full bg-red-500 hover:bg-red-400 text-white font-bold shadow-xs';
      case 'amber-text':
      default:
        return config.permissions.admissionsOpen
          ? 'text-amber-400 hover:text-amber-300 font-semibold'
          : 'text-red-300 hover:text-red-200 font-semibold';
    }
  };

  const handleBannerAction = () => {
    if (bannerTarget === 'none') return;
    if (bannerTarget === 'apply-admission') {
      if (onApplyForAdmission && config.permissions.admissionsOpen) {
        onApplyForAdmission();
        return;
      }
      if (onNavigateSection) {
        onNavigateSection('admissions');
        return;
      }
    }
    if (bannerTarget === 'alumni-toppers' && onOpenAlumniPage) {
      onOpenAlumniPage();
      return;
    }
    if (bannerTarget === 'event-gallery') {
      const firstAlbumId = config.eventGalleries?.[0]?.id;
      if (onOpenEventGalleryPage && firstAlbumId) {
        onOpenEventGalleryPage(firstAlbumId);
        return;
      }
    }
    const targetId = bannerTarget === 'apply-admission' ? 'admissions' : bannerTarget;
    if (onNavigateSection) {
      onNavigateSection(targetId);
      return;
    }
    document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="hero" className="relative w-full max-w-[100vw] bg-slate-950 text-white overflow-hidden">
      {/* Scrolling Announcements Bar */}
      {config.permissions.showAnnouncementBanner && (
        <div className="bg-blue-950 text-slate-100 border-b border-blue-900/70">
          <div className="w-full px-4 sm:px-6 lg:px-10 py-2 flex items-center gap-3 sm:gap-4 overflow-hidden">
            <div className="relative z-10 pr-3 sm:pr-4 border-r border-blue-700/70 flex items-center shrink-0">
              {bannerTarget === 'none' ? (
                <span
                  className={`text-[11px] sm:text-xs tracking-wide whitespace-nowrap shrink-0 transition-colors ${getBannerButtonClass()}`}
                >
                  {bannerLabelText}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleBannerAction}
                  className={`text-[11px] sm:text-xs tracking-wide whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${getBannerButtonClass()}`}
                >
                  {bannerLabelText}
                </button>
              )}
            </div>
            <div className="overflow-hidden relative flex-1 min-w-0 py-0.5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-blue-950 to-transparent z-10"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-blue-950 to-transparent z-10"
              />
              <div className="animate-marquee text-xs text-slate-200 whitespace-nowrap">
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex shrink-0 items-center gap-8 pl-4 pr-8"
                  >
                    {displayAnnouncements.map((item, idx) => (
                      <span key={`${dup}-${idx}`} className="inline-flex items-center gap-8">
                        <span>{item}</span>
                        <span aria-hidden="true" className="text-amber-400/80">
                          ·
                        </span>
                      </span>
                    ))}
                  </div>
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
                <HeroSlideBackground
                  slide={slide}
                  priority={idx === 0}
                  altText={`${slide.title || 'SRT Universal School'} – Sathyamangalam Campus`}
                />
              </div>
            ))}
          </div>

          {/* Foreground Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-24 sm:py-14 lg:py-16 w-full">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
              {/* Left 7 Columns: Grand Headline, Trust Highlights, CTAs */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6 min-w-0">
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
                  {(() => {
                    const yearsStat = config.statistics?.find((s) => s.id === 'years');
                    const resultsStat = config.statistics?.find((s) => s.id === 'results');
                    const yearsLabel = yearsStat
                      ? `${yearsStat.value.toLocaleString('en-IN')}${yearsStat.suffix || ''}`
                      : '27+';
                    const resultsLabel = resultsStat
                      ? `${resultsStat.value.toLocaleString('en-IN')}${resultsStat.suffix || ''}`
                      : '100%';
                    return (
                      <>
                        <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-amber-400/30 text-amber-300 font-semibold backdrop-blur-xs">
                          Est. {config.establishedYear || '1999'} · {yearsLabel} Years Excellence
                        </span>
                        <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-white/15 text-slate-100 font-semibold backdrop-blur-xs">
                          {resultsLabel} Board Results
                        </span>
                        <span className="px-3 py-1.5 rounded-lg bg-slate-900/75 border border-white/15 text-slate-100 font-semibold backdrop-blur-xs">
                          {(config.studentTeacherRatio?.match(/\b\d+\s*:\s*\d+\b/)?.[0] || '25:1').replace(/\s+/g, '')}{' '}
                          Student-Teacher Ratio
                        </span>
                      </>
                    );
                  })()}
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

              {/* Right 5 Columns: Larger Animated 3-Slide Showcase (Doctors, Engineers & Recent 10th/12th Toppers) */}
              <div className="lg:col-span-5 flex flex-col items-center min-w-0">
                <div
                  onMouseEnter={() => setAlumniHovered(true)}
                  onMouseLeave={() => setAlumniHovered(false)}
                  className="w-full max-w-xl rounded-3xl bg-slate-900/90 backdrop-blur-md border-2 border-amber-400/50 shadow-[0_24px_60px_rgba(2,6,23,0.75)] overflow-hidden flex flex-col transition-all"
                >
                  {/* Top 3-Slide Switcher Header */}
                  <div className="px-3.5 sm:px-4 py-3 bg-gradient-to-r from-blue-950/95 via-slate-900 to-blue-950/95 border-b border-white/10">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { idx: 0 as const, label: 'Doctors of SRT', icon: Stethoscope },
                        { idx: 1 as const, label: 'Engineers of SRT', icon: Cpu },
                        { idx: 2 as const, label: 'Recent Toppers', icon: Trophy }
                      ].map((tab) => {
                        const TabIcon = tab.icon;
                        const active = alumniSlideIndex === tab.idx;
                        return (
                          <button
                            key={tab.idx}
                            type="button"
                            onClick={() => setAlumniSlideIndex(tab.idx)}
                            className={`inline-flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-slate-950 shadow-md scale-[1.02]'
                                : 'bg-white/10 text-slate-200 hover:bg-white/20'
                            }`}
                          >
                            <TabIcon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Animated 3-Slide Viewport */}
                  <div className="relative overflow-hidden">
                    <div
                      className="flex transition-transform duration-700 ease-out"
                      style={{ transform: `translateX(-${alumniSlideIndex * 100}%)` }}
                    >
                      {/* SLIDE 1 & SLIDE 2: DOCTORS OF SRT & ENGINEERS OF SRT (Up to 5 Top Priority · Photo + Name + Marks%) */}
                      {[
                        {
                          key: 'doctors',
                          heading: 'Doctors of SRT',
                          badgeText: 'Top Priority Medical Achievers',
                          icon: Stethoscope,
                          accentClass: 'text-emerald-300 border-emerald-400/45 bg-emerald-500/15',
                          items: doctorsShowcase
                        },
                        {
                          key: 'engineers',
                          heading: 'Engineers of SRT',
                          badgeText: 'Top Priority Engineering Achievers',
                          icon: Cpu,
                          accentClass: 'text-amber-300 border-amber-400/45 bg-amber-500/15',
                          items: engineersShowcase
                        }
                      ].map((slideGroup) => {
                        const GroupIcon = slideGroup.icon;
                        return (
                          <div
                            key={slideGroup.key}
                            className="w-full min-w-full shrink-0 overflow-hidden p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                                <GroupIcon className="w-4 h-4" />
                              </div>
                              <div className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                                {slideGroup.heading}
                              </div>
                            </div>

                            {slideGroup.items.length === 0 ? (
                              <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 text-center text-xs text-slate-300">
                                Mark alumni as Top Priority in Admin &rarr; Alumni &amp; Toppers.
                              </div>
                            ) : (
                              <div className="space-y-2">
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
                                      className="p-2.5 rounded-2xl bg-slate-950/80 border border-white/10 hover:border-amber-400/50 transition-all flex items-center justify-between gap-3 text-left"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        {person.photo ? (
                                          <img
                                            src={person.photo}
                                            alt={`${person.name} – SRT Universal School`}
                                            className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400/80 shrink-0 bg-slate-800"
                                          />
                                        ) : (
                                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-900 to-slate-900 border-2 border-amber-400/70 text-amber-300 font-display font-bold text-sm flex items-center justify-center shrink-0">
                                            {initials}
                                          </div>
                                        )}

                                        <div className="font-display font-bold text-xs sm:text-sm text-white truncate">
                                          {person.name}
                                        </div>
                                      </div>

                                      <span
                                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 ${slideGroup.accentClass}`}
                                      >
                                        {person.marks}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* SLIDE 3: RECENT 5 YEARS TOPPERS (CLASS 12th & CLASS 10th · Min 3 Each · Photo + Name + Marks%) */}
                      <div className="w-full min-w-full shrink-0 overflow-hidden p-4 sm:p-5 space-y-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
                            <Trophy className="w-4 h-4" />
                          </div>
                          <div className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                            Recent Toppers
                          </div>
                        </div>

                        <div className="space-y-3">
                          {[
                            {
                              groupLabel: 'Class 12th Toppers',
                              badgeColor: 'text-amber-300 border-amber-400/45 bg-amber-500/15',
                              rows: toppers12
                            },
                            {
                              groupLabel: 'Class 10th Toppers',
                              badgeColor: 'text-sky-300 border-sky-400/45 bg-sky-500/15',
                              rows: toppers10
                            }
                          ].map((clsGroup) => (
                            <div key={clsGroup.groupLabel} className="space-y-1.5">
                              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                                {clsGroup.groupLabel}
                              </div>
                              {clsGroup.rows.length === 0 ? (
                                <div className="p-2.5 rounded-xl bg-slate-950/60 border border-white/10 text-[11px] text-slate-400">
                                  Add toppers in Admin &rarr; Alumni &amp; Toppers.
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  {clsGroup.rows.map((topper) => {
                                    const initials = topper.name
                                      .split(/\s+/)
                                      .slice(0, 2)
                                      .map((p) => p[0] || '')
                                      .join('')
                                      .toUpperCase();

                                    return (
                                      <div
                                        key={topper.id}
                                        className="p-2 rounded-xl bg-slate-950/80 border border-white/10 hover:border-amber-400/45 transition-all flex items-center justify-between gap-2.5 text-left"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          {topper.photo ? (
                                            <img
                                              src={topper.photo}
                                              alt={`${topper.name} – SRT Universal School`}
                                              className="w-10 h-10 rounded-lg object-cover border border-amber-400/80 shrink-0 bg-slate-800"
                                            />
                                          ) : (
                                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-900 to-slate-900 border border-amber-400/70 text-amber-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
                                              {initials}
                                            </div>
                                          )}

                                          <div className="font-display font-bold text-xs text-white truncate">
                                            {topper.name}
                                          </div>
                                        </div>

                                        <span
                                          className={`px-2 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-bold whitespace-nowrap shrink-0 ${clsGroup.badgeColor}`}
                                        >
                                          {topper.marks}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom 3 Dots + Prominent View More Button */}
                  <div className="px-4 pb-4 pt-2.5 border-t border-white/10 bg-slate-950/60 space-y-2.5">
                    <div className="flex items-center justify-center gap-2">
                      {[0, 1, 2].map((idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setAlumniSlideIndex(idx as 0 | 1 | 2)}
                          aria-label={
                            idx === 0
                              ? 'Show Doctors of SRT slide'
                              : idx === 1
                              ? 'Show Engineers of SRT slide'
                              : 'Show Recent Toppers slide'
                          }
                          className={`h-1.5 rounded-full transition-all cursor-pointer ${
                            alumniSlideIndex === idx
                              ? 'w-8 bg-amber-400'
                              : 'w-2 bg-white/30 hover:bg-white/60'
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={onOpenAlumniPage}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(245,158,11,0.4)] transition-all cursor-pointer"
                    >
                      <span>View More</span>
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
