import React, { useState, useEffect, useRef } from 'react';
import {
  GraduationCap,
  MonitorPlay,
  Trophy,
  ShieldCheck,
  Bus,
  Palette,
  Compass,
  Target,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Play,
  Film,
  ArrowRight
} from 'lucide-react';
import { WhyChooseItem } from '../data/schoolData';
import { useSchoolConfig } from '../context/schoolContextCore';
import { extractYouTubeVideoId, formatExactLikes } from '../utils/socialHighlights';

const ICON_MAP: Record<WhyChooseItem['iconName'], React.FC<{ className?: string }>> = {
  GraduationCap,
  MonitorPlay,
  Trophy,
  ShieldCheck,
  Bus,
  Palette
};

const LIKED_CAMPUS_VIDEOS_STORAGE_KEY = 'srt_liked_campus_videos';

export const AboutAndStats: React.FC = () => {
  const { config, toggleCampusVideoLike } = useSchoolConfig();
  const { about, whyChooseUs, statistics, permissions } = config;
  const campusVideos = config.campusOverviewVideos || [];
  const eventVideos = config.latestEventVideos || [];

  const [campusVideoIndex, setCampusVideoIndex] = useState(0);
  const [likedVideos, setLikedVideos] = useState<Record<string, boolean>>({});
  const [likingVideoIds, setLikingVideoIds] = useState<Record<string, boolean>>({});
  const [eventVideoIndex, setEventVideoIndex] = useState(0);
  const [isMounted, setIsMounted] = useState(false);
  const campusIframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = window.localStorage.getItem(LIKED_CAMPUS_VIDEOS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Record<string, boolean>;
        if (parsed && typeof parsed === 'object') {
          setLikedVideos(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleToggleCampusVideoLike = async (videoId: string) => {
    if (likingVideoIds[videoId]) return;
    const currentlyLiked = Boolean(likedVideos[videoId]);
    const nextLiked = !currentlyLiked;
    const delta: 1 | -1 = nextLiked ? 1 : -1;

    setLikedVideos((prev) => {
      const updated = { ...prev, [videoId]: nextLiked };
      try {
        window.localStorage.setItem(LIKED_CAMPUS_VIDEOS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore storage errors
      }
      return updated;
    });

    setLikingVideoIds((prev) => ({ ...prev, [videoId]: true }));
    try {
      await toggleCampusVideoLike(videoId, delta);
    } finally {
      setLikingVideoIds((prev) => ({ ...prev, [videoId]: false }));
    }
  };

  const safeCampusIdx = campusVideos.length > 0 ? campusVideoIndex % campusVideos.length : 0;
  const activeCampusVideo = campusVideos[safeCampusIdx];
  const campusYouTubeId = activeCampusVideo ? extractYouTubeVideoId(activeCampusVideo.videoUrl) : '';

  const safeEventIdx = eventVideos.length > 0 ? eventVideoIndex % eventVideos.length : 0;
  const activeEventVideo = eventVideos[safeEventIdx];
  const eventYouTubeId = activeEventVideo ? extractYouTubeVideoId(activeEventVideo.youtubeUrl) : '';

  const handlePrevCampusVideo = () => {
    if (campusVideos.length <= 1) return;
    setCampusVideoIndex((prev) => (prev - 1 + campusVideos.length) % campusVideos.length);
  };

  const handleNextCampusVideo = () => {
    if (campusVideos.length <= 1) return;
    setCampusVideoIndex((prev) => (prev + 1) % campusVideos.length);
  };

  // Auto-advance Overall Campus Video when YouTube video finishes (playerState === 0)
  useEffect(() => {
    if (!campusYouTubeId || campusVideos.length <= 1) return;
    const onMessage = (event: MessageEvent) => {
      if (typeof event.data !== 'string') return;
      try {
        const parsed = JSON.parse(event.data) as {
          event?: string;
          info?: { playerState?: number };
        };
        if (parsed.event === 'infoDelivery' && parsed.info?.playerState === 0) {
          setCampusVideoIndex((prev) => (prev + 1) % campusVideos.length);
        }
      } catch {
        // ignore unrelated postMessages
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [campusYouTubeId, campusVideos.length]);

  const statsRef = useRef<HTMLDivElement | null>(null);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [counts, setCounts] = useState<number[]>(statistics.map((s) => s.value));

  useEffect(() => {
    setCounts(statistics.map((s) => s.value));
  }, [statistics]);

  useEffect(() => {
    const node = statsRef.current;
    if (!node || hasAnimated) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const duration = 1200;
          const startTime = performance.now();

          const step = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCounts(
              statistics.map((stat) =>
                progress === 1 ? stat.value : Math.max(1, Math.round(stat.value * eased))
              )
            );
            if (progress < 1) {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasAnimated, statistics]);

  return (
    <>
      {/* SECTION 2: ABOUT US & CORRESPONDENT MESSAGE */}
      <section
        id="about"
        className="scroll-mt-16 py-8 sm:py-12 lg:py-14 w-full max-w-[100vw] overflow-x-hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* Section Header & History Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-5 min-w-0">
              <div className="text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400 break-words">
                About {config.name} · Established {config.establishedYear || '1999'} · UDISE Code: {config.udiseCode || '33101601003'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight break-words">
                {about.historyTitle}
              </h2>
              {config.officialRegisteredName && (
                <div className="text-xs sm:text-sm font-semibold text-blue-950 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3.5 py-2 rounded-xl break-words">
                  Officially Registered as: <span className="font-bold">{config.officialRegisteredName}</span> ({config.schoolType})
                </div>
              )}
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                {about.historyText}
              </p>

              {/* Key Highlights Row */}
              <div className="pt-2 sm:pt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {about.keyHighlights.map((hl, idx) => (
                  <div
                    key={`${hl.label}-${idx}`}
                    className="p-3.5 sm:p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 min-w-0"
                  >
                    <div className="text-xs text-slate-500 dark:text-slate-400 break-words">{hl.label}</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white break-words">
                      {hl.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Additional Custom School Details configured in Admin Settings */}
              {config.additionalDetails && config.additionalDetails.length > 0 && (
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {config.additionalDetails.map((detail) => (
                    <div
                      key={detail.id}
                      className="px-4 py-3 rounded-xl bg-blue-50/60 dark:bg-slate-800/40 border border-blue-200/60 dark:border-slate-700/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-3 min-w-0"
                    >
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400 break-words">
                        {detail.label}
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-blue-950 dark:text-amber-400 sm:text-right break-words">
                        {detail.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Vision & Mission Cards */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2.5 text-blue-900 dark:text-amber-400 font-display font-semibold text-lg">
                  <Compass className="w-5 h-5 shrink-0" />
                  <h3>Our Vision</h3>
                </div>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {about.vision}
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2.5 text-blue-900 dark:text-amber-400 font-display font-semibold text-lg">
                  <Target className="w-5 h-5 shrink-0" />
                  <h3>Our Mission</h3>
                </div>
                <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                  {about.mission.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-1" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* 1. OVERALL CAMPUS VIDEO THEATER (Autoplay · No Pause Button · Arrows · Likes · Auto-Advance on End) */}
          {activeCampusVideo && (
            <div
              id="campus-showcase"
              className="scroll-mt-20 rounded-3xl bg-slate-950 text-white border border-amber-400/35 shadow-2xl overflow-hidden"
            >
              <div className="px-5 sm:px-8 py-4 sm:py-5 border-b border-white/10 bg-gradient-to-r from-blue-950 via-slate-950 to-slate-900 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/45 text-amber-300 flex items-center justify-center shrink-0">
                    <Film className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                      {config.globalCms?.sectionCopy?.campusTourBadge || 'Overall Campus Showcase Tour'}
                    </div>
                    <h3 className="font-display text-base sm:text-xl font-bold text-white truncate">
                      {activeCampusVideo.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={Boolean(likingVideoIds[activeCampusVideo.id])}
                    onClick={() => {
                      void handleToggleCampusVideoLike(activeCampusVideo.id);
                    }}
                    aria-pressed={Boolean(likedVideos[activeCampusVideo.id])}
                    aria-label={
                      likedVideos[activeCampusVideo.id]
                        ? 'Unlike campus video'
                        : 'Like campus video'
                    }
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-75 ${
                      likedVideos[activeCampusVideo.id]
                        ? 'bg-rose-500 border-rose-400 text-white shadow-md'
                        : 'bg-white/10 border-white/15 text-slate-100 hover:bg-white/20'
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 transition-transform ${
                        likedVideos[activeCampusVideo.id] ? 'fill-current scale-110' : ''
                      }`}
                    />
                    <span>{formatExactLikes(activeCampusVideo.likesCount)}</span>
                  </button>

                  {campusVideos.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handlePrevCampusVideo}
                        aria-label="Previous campus video"
                        className="w-9 h-9 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-slate-950 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextCampusVideo}
                        aria-label="Next campus video"
                        className="w-9 h-9 rounded-xl bg-white/10 hover:bg-amber-500 hover:text-slate-950 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Continuous Non-Pausable Autoplay Viewport */}
              <div className="relative aspect-video w-full bg-black overflow-hidden">
                <div
                  key={activeCampusVideo.id}
                  className="w-full h-full animate-fadeIn pointer-events-none select-none"
                >
                  {!isMounted ? (
                    <div className="w-full h-full bg-slate-950" aria-hidden="true" />
                  ) : campusYouTubeId ? (
                    <iframe
                      ref={campusIframeRef}
                      src={`https://www.youtube.com/embed/${campusYouTubeId}?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&cc_load_policy=0&iv_load_policy=3&modestbranding=1&rel=0&playsinline=1&enablejsapi=1${
                        campusVideos.length <= 1 ? `&loop=1&playlist=${campusYouTubeId}` : ''
                      }`}
                      onLoad={() => {
                        campusIframeRef.current?.contentWindow?.postMessage(
                          JSON.stringify({ event: 'listening' }),
                          '*'
                        );
                      }}
                      title={activeCampusVideo.title}
                      tabIndex={-1}
                      className="w-full h-full border-0 pointer-events-none"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    />
                  ) : (
                    <video
                      key={activeCampusVideo.videoUrl}
                      src={activeCampusVideo.videoUrl}
                      autoPlay
                      muted
                      playsInline
                      controls={false}
                      disablePictureInPicture
                      loop={campusVideos.length <= 1}
                      onEnded={handleNextCampusVideo}
                      className="w-full h-full object-cover pointer-events-none select-none"
                    />
                  )}
                </div>

                {/* Arrow overlays on left/right */}
                {campusVideos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={handlePrevCampusVideo}
                      aria-label="Previous campus video"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-amber-500 text-white hover:text-slate-950 border border-white/20 flex items-center justify-center transition-all cursor-pointer shadow-lg"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleNextCampusVideo}
                      aria-label="Next campus video"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-slate-950/75 hover:bg-amber-500 text-white hover:text-slate-950 border border-white/20 flex items-center justify-center transition-all cursor-pointer shadow-lg"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent p-4 sm:p-6 flex flex-wrap items-end justify-between gap-3">
                  <p className="text-xs sm:text-sm text-slate-200 max-w-2xl">
                    {activeCampusVideo.subtitle}
                  </p>
                  {campusVideos.length > 1 && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/80 border border-white/15 text-[11px] font-bold text-amber-300">
                      Video {safeCampusIdx + 1} / {campusVideos.length} · Auto-Advancing
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. LATEST EVENTS VIDEO PLAYER CAROUSEL (Inline YouTube Video Embed Player · Slide With Arrows) */}
          {activeEventVideo && (
            <div
              id="latest-events"
              className="scroll-mt-20 rounded-3xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-5 sm:p-8 space-y-5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-blue-900 dark:text-amber-400">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{activeEventVideo.badgeLabel || 'LATEST CELEBRATION'}</span>
                    {activeEventVideo.eventDate && (
                      <span className="text-slate-500 dark:text-slate-400 font-semibold normal-case tracking-normal">
                        · {activeEventVideo.eventDate}
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                    {activeEventVideo.title}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {eventVideos.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setEventVideoIndex(
                            (prev) => (prev - 1 + eventVideos.length) % eventVideos.length
                          )
                        }
                        aria-label="Previous event video"
                        className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 px-1">
                        {safeEventIdx + 1} / {eventVideos.length}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEventVideoIndex((prev) => (prev + 1) % eventVideos.length)
                        }
                        aria-label="Next event video"
                        className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 hover:bg-amber-500 hover:text-slate-950 border border-slate-300 dark:border-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <a
                    href="#gallery"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold hover:opacity-95 transition-opacity"
                  >
                    <span>Event Photo Gallery</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg aspect-video w-full">
                {!isMounted ? (
                  <div className="w-full h-full bg-slate-950" aria-hidden="true" />
                ) : eventYouTubeId ? (
                  <iframe
                    key={activeEventVideo.id}
                    src={`https://www.youtube.com/embed/${eventYouTubeId}?rel=0&modestbranding=1`}
                    title={activeEventVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    key={activeEventVideo.id}
                    src={activeEventVideo.youtubeUrl}
                    controls
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )}
              </div>

              {activeEventVideo.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeEventVideo.description}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* SECTION 3: WHY CHOOSE SRT SCHOOL */}
      <section
        id="why-srt"
        className="py-20 lg:py-24 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl space-y-3">
            <div className="text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400">
              {config.globalCms?.sectionCopy?.whyChooseEyebrow || 'The SRT Advantage · Holistic K-12 Ecosystem'}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              {config.globalCms?.sectionCopy?.whyChooseTitle || `Why Families Across Tamil Nadu Trust ${config.name}`}
            </h2>
            <p className="text-base text-slate-600 dark:text-slate-300">
              {config.globalCms?.sectionCopy?.whyChooseSubtitle ||
                'Every aspect of our campus—from faculty mentorship to student safety and athletics—is engineered for measurable student growth.'}
            </p>
          </div>

          {/* Asymmetric Bento Capability Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {whyChooseUs.map((item) => {
              const IconComponent = ICON_MAP[item.iconName] || GraduationCap;
              return (
                <div
                  key={item.id}
                  className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-800/40 dark:hover:border-amber-500/40 transition-all flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-xl bg-blue-950 dark:bg-amber-500/15 text-amber-400 flex items-center justify-center">
                        <IconComponent className="w-5 h-5" />
                      </div>
                      <span className="font-mono text-xs font-semibold text-slate-400 dark:text-slate-500 tabular-nums">
                        {item.number}
                      </span>
                    </div>

                    <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      {item.number}. {item.title}
                    </h3>

                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-blue-900 dark:text-amber-400">
                    {item.metric}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: ANIMATED STATISTICS */}
      {permissions.showStatistics && (
        <section
          ref={statsRef}
          aria-label="School Impact Statistics"
          className="py-16 lg:py-20 bg-blue-950 text-white border-b border-blue-900"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {statistics.map((stat, idx) => (
                <div
                  key={stat.id}
                  className="p-6 rounded-2xl bg-slate-900/60 border border-blue-800/60 space-y-2"
                >
                  <div className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-amber-400 tabular-nums tracking-tight">
                    {(counts[idx] ?? stat.value).toLocaleString()}
                    {stat.suffix}
                  </div>
                  <div className="text-base font-semibold text-white">{stat.label}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{stat.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
};
