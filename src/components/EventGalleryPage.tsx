import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Images,
  X,
  ZoomIn
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { getLightboxIndex } from '../utils/schoolUtils';
import { SafeImage } from './SafeImage';

interface EventGalleryPageProps {
  albumId: string | null;
  onSelectAlbum: (albumId: string) => void;
  onBackToGallery: () => void;
}

export const EventGalleryPage: React.FC<EventGalleryPageProps> = ({
  albumId,
  onSelectAlbum,
  onBackToGallery
}) => {
  const { config } = useSchoolConfig();
  const albums = config.eventGalleries || [];
  const activeAlbum =
    (albumId ? albums.find((a) => a.id === albumId) : undefined) || albums[0] || null;
  const photos = activeAlbum?.photos || [];

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setLightboxIndex(null);
  }, [activeAlbum?.id]);

  const handleLightboxNav = useCallback(
    (direction: 'next' | 'prev') => {
      if (lightboxIndex === null || photos.length === 0) return;
      setLightboxIndex(getLightboxIndex(lightboxIndex, photos.length, direction));
    },
    [lightboxIndex, photos.length]
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') handleLightboxNav('next');
      if (e.key === 'ArrowLeft') handleLightboxNav('prev');
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, handleLightboxNav]);

  const currentLightboxPhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <main className="flex-1 pt-24 pb-20 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Top Back Navigation & Event Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToGallery}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-900 dark:hover:border-amber-500 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-blue-900 dark:text-amber-400" />
            <span>{config.globalCms?.sectionCopy?.backToGalleryButton || 'Back to Campus Gallery'}</span>
          </button>

          {albums.length > 1 && (
            <div
              role="navigation"
              aria-label="Other School Events"
              className="flex flex-wrap items-center gap-1.5"
            >
              {albums.map((album) => {
                const isActive = activeAlbum?.id === album.id;
                return (
                  <button
                    key={album.id}
                    type="button"
                    onClick={() => onSelectAlbum(album.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500/60'
                    }`}
                  >
                    {album.title}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {!activeAlbum ? (
          <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <Images className="w-10 h-10 text-amber-500 mx-auto" />
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              Event Gallery Not Found
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              No campus event photo albums are available right now.
            </p>
          </div>
        ) : (
          <>
            {/* Event Header Card */}
            <header className="p-6 sm:p-8 lg:p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider">
                <span className="px-3 py-1 rounded-full bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950">
                  {activeAlbum.category}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Calendar className="w-3.5 h-3.5 text-amber-500" />
                  <span>{activeAlbum.eventDate}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                  <Images className="w-3.5 h-3.5 text-amber-500" />
                  <span>{photos.length} Photos</span>
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
                {activeAlbum.title}
              </h1>

              {activeAlbum.description && (
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-4xl">
                  {activeAlbum.description}
                </p>
              )}
            </header>

            {/* Full Event Photos Grid */}
            {photos.length === 0 ? (
              <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
                No photos have been uploaded to this event yet. Add photos in Admin &rarr; Website Editor.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {photos.map((photo, pIdx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(pIdx)}
                    className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500/70 shadow-xs hover:shadow-xl transition-all cursor-pointer text-left"
                  >
                    <SafeImage
                      src={photo.url}
                      alt={
                        photo.caption ||
                        `${activeAlbum.title} Photo ${pIdx + 1} – SRT Universal School`
                      }
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-slate-950/75 border border-white/15 text-[11px] font-semibold text-white">
                      {pIdx + 1} / {photos.length}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent p-4 flex items-end justify-between gap-2">
                      <span className="text-xs font-medium text-white line-clamp-2">
                        {photo.caption || `${activeAlbum.title} · Photo ${pIdx + 1}`}
                      </span>
                      <ZoomIn className="w-4 h-4 text-amber-400 shrink-0" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Full-Screen Photo Lightbox Dialog */}
      {currentLightboxPhoto && activeAlbum && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Photo Lightbox: ${activeAlbum.title}`}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
        >
          <div className="relative max-w-5xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 text-white">
              <div className="text-xs sm:text-sm font-medium text-slate-300">
                <span className="text-amber-400 font-semibold">{activeAlbum.category}</span> ·{' '}
                {activeAlbum.eventDate} · Photo {(lightboxIndex ?? 0) + 1} of {photos.length}
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close photo lightbox"
                className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative h-[320px] sm:h-[520px] bg-slate-950 flex items-center justify-center">
              <SafeImage
                src={currentLightboxPhoto.url}
                alt={currentLightboxPhoto.caption || activeAlbum.title}
                className="w-full h-full object-contain"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleLightboxNav('prev')}
                    aria-label="Previous photo"
                    className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/85 hover:bg-amber-500 text-white hover:text-slate-950 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLightboxNav('next')}
                    aria-label="Next photo"
                    className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/85 hover:bg-amber-500 text-white hover:text-slate-950 border border-white/15 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6 bg-slate-900 text-white space-y-1.5">
              <h2 className="font-display text-lg font-bold">{activeAlbum.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                {currentLightboxPhoto.caption || activeAlbum.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
