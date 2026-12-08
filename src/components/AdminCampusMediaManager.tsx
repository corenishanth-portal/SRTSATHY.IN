import React, { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Film,
  Heart,
  Images,
  Play,
  Plus,
  Trash2,
  Upload,
  Video
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import type {
  CampusOverviewVideo,
  EventGalleryAlbum,
  EventGalleryPhoto,
  GalleryCategory,
  LatestEventVideo
} from '../data/schoolData';
import { deleteImageFromSupabase, uploadMediaFileToSupabase } from '../lib/supabase';
import { processAndUploadImageToSupabase } from '../utils/imagePipeline';
import { extractYouTubeVideoId } from '../utils/socialHighlights';
import { EditableSectionCard } from './EditableSectionCard';
import { SafeImage } from './SafeImage';

interface AdminCampusMediaManagerProps {
  onToast?: (msg: string) => void;
}

type MediaTab = 'campus-videos' | 'event-videos' | 'event-galleries';

const CATEGORIES_LIST: Exclude<GalleryCategory, 'All'>[] = [
  'Annual Day',
  'Sports Day',
  'Cultural',
  'Festivals',
  'Achievements'
];

const MEDIA_TABLES_SQL = `-- Run once in Supabase Dashboard -> SQL Editor
create table if not exists public.campus_videos (
  id text primary key,
  title text not null,
  subtitle text not null default '',
  video_url text not null,
  likes_count integer not null default 0,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.latest_event_videos (
  id text primary key,
  badge_label text not null default 'LATEST CELEBRATION',
  title text not null,
  youtube_url text not null,
  description text not null default '',
  event_date text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.event_galleries (
  id text primary key,
  title text not null,
  category text not null default 'Annual Day',
  event_date text not null default '',
  description text not null default '',
  photos jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.campus_videos to anon, authenticated;
grant select, insert, update, delete on public.latest_event_videos to anon, authenticated;
grant select, insert, update, delete on public.event_galleries to anon, authenticated;

alter table public.campus_videos disable row level security;
alter table public.latest_event_videos disable row level security;
alter table public.event_galleries disable row level security;`;

export const AdminCampusMediaManager: React.FC<AdminCampusMediaManagerProps> = ({ onToast }) => {
  const { config, updateConfig, saveConfig, syncMediaToDedicatedTables } = useSchoolConfig();
  const [activeTab, setActiveTab] = useState<MediaTab>('campus-videos');
  const [copiedSql, setCopiedSql] = useState(false);
  const [syncingTables, setSyncingTables] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingPhotosForAlbum, setUploadingPhotosForAlbum] = useState<string | null>(null);

  // Add Campus Video state
  const [newCampusVidTitle, setNewCampusVidTitle] = useState('');
  const [newCampusVidSub, setNewCampusVidSub] = useState('');
  const [newCampusVidUrl, setNewCampusVidUrl] = useState('');
  const [newCampusVidLikes, setNewCampusVidLikes] = useState('0');

  // Add Latest Event Video state
  const [newEventVidBadge, setNewEventVidBadge] = useState('LATEST CELEBRATION');
  const [newEventVidTitle, setNewEventVidTitle] = useState('');
  const [newEventVidUrl, setNewEventVidUrl] = useState('');
  const [newEventVidDate, setNewEventVidDate] = useState('2026');
  const [newEventVidDesc, setNewEventVidDesc] = useState('');

  // Add New Event Gallery Album state
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [newAlbumCat, setNewAlbumCat] = useState<Exclude<GalleryCategory, 'All'>>('Annual Day');
  const [newAlbumDate, setNewAlbumDate] = useState('March 2026');
  const [newAlbumDesc, setNewAlbumDesc] = useState('');

  const notify = (msg: string) => onToast?.(msg);

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(MEDIA_TABLES_SQL);
      setCopiedSql(true);
      notify('Copied 3-table Campus Video & Gallery SQL to clipboard.');
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      notify('See supabase/migrations/20261208_campus_videos_events_gallery.sql');
    }
  };

  const handleSyncTables = async () => {
    setSyncingTables(true);
    const { error, tablesReady } = await syncMediaToDedicatedTables();
    setSyncingTables(false);
    if (tablesReady) {
      notify('All 3 tables (campus_videos, latest_event_videos, event_galleries) synced!');
    } else {
      notify(`Run "Copy 3-Media SQL" once in Supabase SQL Editor first (${error || 'missing table'}).`);
    }
  };

  // --- Campus Video Actions ---
  const handleUploadCampusVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingVideo(true);
    notify('Uploading campus video to Supabase...');
    try {
      const url = await uploadMediaFileToSupabase(file, 'campus-videos');
      setNewCampusVidUrl(url);
      notify('Campus video uploaded and ready.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingVideo(false);
      e.target.value = '';
    }
  };

  const handleAddCampusVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampusVidTitle.trim() || !newCampusVidUrl.trim()) {
      notify('Enter a video title and upload a video or paste a YouTube/MP4 link.');
      return;
    }
    const item: CampusOverviewVideo = {
      id: `cvid-${Date.now()}`,
      title: newCampusVidTitle.trim(),
      subtitle: newCampusVidSub.trim() || 'SRT Universal School Campus Showcase',
      videoUrl: newCampusVidUrl.trim(),
      likesCount: Math.max(0, Number.parseInt(newCampusVidLikes, 10) || 0)
    };
    const nextConfig = {
      ...config,
      campusOverviewVideos: [...(config.campusOverviewVideos || []), item]
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    setNewCampusVidTitle('');
    setNewCampusVidSub('');
    setNewCampusVidUrl('');
    setNewCampusVidLikes('0');
    notify('Campus video added and saved.');
  };

  const handleDeleteCampusVideo = async (vid: CampusOverviewVideo) => {
    await deleteImageFromSupabase(vid.videoUrl);
    const nextConfig = {
      ...config,
      campusOverviewVideos: (config.campusOverviewVideos || []).filter((v) => v.id !== vid.id)
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    notify(`Deleted campus video "${vid.title}" from website & database.`);
  };

  // --- Latest Event Video Actions ---
  const handleAddEventVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventVidTitle.trim() || !newEventVidUrl.trim()) {
      notify('Enter an event title and paste a YouTube video link.');
      return;
    }
    const item: LatestEventVideo = {
      id: `evid-${Date.now()}`,
      badgeLabel: newEventVidBadge.trim() || 'LATEST CELEBRATION',
      title: newEventVidTitle.trim(),
      youtubeUrl: newEventVidUrl.trim(),
      description: newEventVidDesc.trim(),
      eventDate: newEventVidDate.trim() || '2026'
    };
    const nextConfig = {
      ...config,
      latestEventVideos: [item, ...(config.latestEventVideos || [])]
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    setNewEventVidTitle('');
    setNewEventVidUrl('');
    setNewEventVidDesc('');
    notify('Latest event YouTube video added & saved.');
  };

  const handleDeleteEventVideo = async (evId: string) => {
    const nextConfig = {
      ...config,
      latestEventVideos: (config.latestEventVideos || []).filter((v) => v.id !== evId)
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    notify('Deleted event video from website & database.');
  };

  // --- Event Photo Gallery Actions ---
  const handleAddEventAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlbumTitle.trim() || !newAlbumDesc.trim()) {
      notify('Enter Event Title and Event Description.');
      return;
    }
    const album: EventGalleryAlbum = {
      id: `egal-${Date.now()}`,
      title: newAlbumTitle.trim(),
      category: newAlbumCat,
      eventDate: newAlbumDate.trim() || '2026',
      description: newAlbumDesc.trim(),
      photos: []
    };
    const nextConfig = {
      ...config,
      eventGalleries: [album, ...(config.eventGalleries || [])]
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    setNewAlbumTitle('');
    setNewAlbumDesc('');
    notify(`Created event gallery "${album.title}". Now upload photos into it.`);
  };

  const handleUploadPhotosToAlbum = async (
    albumId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setUploadingPhotosForAlbum(albumId);
    notify(`Optimizing & uploading ${files.length} photo(s) to WebP...`);
    try {
      const uploadedPhotos: EventGalleryPhoto[] = [];
      for (const file of files) {
        const res = await processAndUploadImageToSupabase(file, 'gallery');
        uploadedPhotos.push({
          id: `egp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: res.publicUrl,
          caption: ''
        });
      }

      const nextConfig = {
        ...config,
        eventGalleries: (config.eventGalleries || []).map((album) =>
          album.id === albumId
            ? { ...album, photos: [...album.photos, ...uploadedPhotos] }
            : album
        )
      };
      updateConfig(() => nextConfig);
      await saveConfig(nextConfig);
      notify(`Uploaded ${uploadedPhotos.length} photo(s) and updated Event Gallery & database!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhotosForAlbum(null);
      e.target.value = '';
    }
  };

  const handleDeleteAlbumPhoto = async (albumId: string, photo: EventGalleryPhoto) => {
    await deleteImageFromSupabase(photo.url);
    const nextConfig = {
      ...config,
      eventGalleries: (config.eventGalleries || []).map((album) =>
        album.id === albumId
          ? { ...album, photos: album.photos.filter((p) => p.id !== photo.id) }
          : album
      )
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    notify('Photo deleted from Event Gallery & Supabase database.');
  };

  const handleDeleteEntireAlbum = async (album: EventGalleryAlbum) => {
    await Promise.all(album.photos.map((p) => deleteImageFromSupabase(p.url)));
    const nextConfig = {
      ...config,
      eventGalleries: (config.eventGalleries || []).filter((a) => a.id !== album.id)
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    notify(`Deleted event "${album.title}" and all its photos from Supabase.`);
  };

  return (
    <div id="admin-campus-media" className="scroll-mt-20 space-y-5 min-w-0 w-full max-w-full">
      {/* Header + 3-Table Database Sync Bar */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-blue-900/20 dark:border-amber-500/35 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                Overall Campus Videos, Latest Event Videos &amp; Event Photo Galleries
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                Replaces Correspondent section with Autoplay Campus Videos, Inline YouTube Event Player, and Event-based Photo Albums. Deleting any photo removes it from database too.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'Copied SQL' : 'Copy 3-Media SQL'}</span>
            </button>
            <button
              type="button"
              onClick={handleSyncTables}
              disabled={syncingTables}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{syncingTables ? 'Syncing...' : 'Sync 3 Media Tables'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
          {[
            {
              id: 'campus-videos',
              label: `1. Overall Campus Videos (${(config.campusOverviewVideos || []).length})`,
              icon: Film
            },
            {
              id: 'event-videos',
              label: `2. Latest Event Videos (${(config.latestEventVideos || []).length})`,
              icon: Video
            },
            {
              id: 'event-galleries',
              label: `3. Event Photo Galleries (${(config.eventGalleries || []).length})`,
              icon: Images
            }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as MediaTab)}
                className={`inline-flex items-center justify-center sm:justify-start gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: OVERALL CAMPUS VIDEOS */}
      {activeTab === 'campus-videos' && (
        <EditableSectionCard
          title="Overall Campus Showcase Videos (Autoplay · No Pause · Likes)"
          subtitle="Upload an MP4/WebM campus tour video or paste a YouTube video link. Videos auto-advance cleanly when finished."
          onSaved={onToast}
        >
          <form
            onSubmit={handleAddCampusVideo}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="text-xs font-bold">+ Add Campus Showcase Video</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Video Title *"
                value={newCampusVidTitle}
                onChange={(e) => setNewCampusVidTitle(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Subtitle / Tagline"
                value={newCampusVidSub}
                onChange={(e) => setNewCampusVidSub(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                placeholder="Paste YouTube / MP4 Link or Upload Video *"
                value={newCampusVidUrl}
                onChange={(e) => setNewCampusVidUrl(e.target.value)}
                className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="number"
                min={0}
                placeholder="Likes"
                value={newCampusVidLikes}
                onChange={(e) => setNewCampusVidLikes(e.target.value)}
                className="w-24 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-950 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingVideo ? 'Uploading...' : 'Upload Video'}</span>
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  className="hidden"
                  onChange={handleUploadCampusVideoFile}
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Campus Video</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {(config.campusOverviewVideos || []).map((vid, idx) => (
              <div
                key={vid.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-blue-900 dark:text-amber-400">
                    Campus Video #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCampusVideo(vid)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={vid.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.campusOverviewVideos || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, campusOverviewVideos: next };
                      });
                    }}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={vid.subtitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.campusOverviewVideos || [])];
                        next[idx] = { ...next[idx], subtitle: val };
                        return { ...prev, campusOverviewVideos: next };
                      });
                    }}
                    className="w-full px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={vid.videoUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.campusOverviewVideos || [])];
                        next[idx] = { ...next[idx], videoUrl: val };
                        return { ...prev, campusOverviewVideos: next };
                      });
                    }}
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                  <div className="flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-500" />
                    <input
                      type="number"
                      min={0}
                      value={vid.likesCount}
                      onChange={(e) => {
                        const val = Math.max(0, Number.parseInt(e.target.value, 10) || 0);
                        updateConfig((prev) => {
                          const next = [...(prev.campusOverviewVideos || [])];
                          next[idx] = { ...next[idx], likesCount: val };
                          return { ...prev, campusOverviewVideos: next };
                        });
                      }}
                      className="w-24 px-2 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </EditableSectionCard>
      )}

      {/* TAB 2: LATEST EVENT VIDEOS (INLINE YOUTUBE PLAYER CAROUSEL) */}
      {activeTab === 'event-videos' && (
        <EditableSectionCard
          title="Latest Events Video Slider (YouTube Embed Player)"
          subtitle="Paste any YouTube event video link to embed & slide directly on the website without leaving the site."
          onSaved={onToast}
        >
          <form
            onSubmit={handleAddEventVideo}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="text-xs font-bold">+ Add Latest Event YouTube Video</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Badge (e.g. LATEST CELEBRATION)"
                value={newEventVidBadge}
                onChange={(e) => setNewEventVidBadge(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Event Video Title *"
                value={newEventVidTitle}
                onChange={(e) => setNewEventVidTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Year / Date (e.g. Feb 2026)"
                value={newEventVidDate}
                onChange={(e) => setNewEventVidDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="url"
                placeholder="Paste YouTube Video Link *"
                value={newEventVidUrl}
                onChange={(e) => setNewEventVidUrl(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Short Event Description"
                value={newEventVidDesc}
                onChange={(e) => setNewEventVidDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Add Event Video</span>
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(config.latestEventVideos || []).map((ev, idx) => {
              const ytId = extractYouTubeVideoId(ev.youtubeUrl);
              return (
                <div
                  key={ev.id}
                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {ev.badgeLabel || 'LATEST CELEBRATION'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteEventVideo(ev.id)}
                      className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {ytId && (
                    <img
                      src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                      alt={ev.title}
                      className="w-full h-32 rounded-lg object-cover bg-slate-900"
                    />
                  )}
                  <input
                    type="text"
                    value={ev.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.latestEventVideos || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, latestEventVideos: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                  />
                  <input
                    type="url"
                    value={ev.youtubeUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.latestEventVideos || [])];
                        next[idx] = { ...next[idx], youtubeUrl: val };
                        return { ...prev, latestEventVideos: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                  <textarea
                    rows={2}
                    value={ev.description}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.latestEventVideos || [])];
                        next[idx] = { ...next[idx], description: val };
                        return { ...prev, latestEventVideos: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              );
            })}
          </div>
        </EditableSectionCard>
      )}

      {/* TAB 3: EVENT PHOTO GALLERIES (ONE DESCRIPTION + MULTI-PHOTO PER EVENT) */}
      {activeTab === 'event-galleries' && (
        <EditableSectionCard
          title="Event Photo Galleries (Recent Cover + All Event Photos)"
          subtitle="Create an event with one description and upload multiple photos into it. Deleting any photo removes it from Supabase too."
          onSaved={onToast}
        >
          <form
            onSubmit={handleAddEventAlbum}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="text-xs font-bold">+ Create New Event Gallery Album</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="Event Title * (e.g. Annual Day 2026)"
                value={newAlbumTitle}
                onChange={(e) => setNewAlbumTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <select
                value={newAlbumCat}
                onChange={(e) =>
                  setNewAlbumCat(e.target.value as Exclude<GalleryCategory, 'All'>)
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {CATEGORIES_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Event Date (e.g. February 2026)"
                value={newAlbumDate}
                onChange={(e) => setNewAlbumDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Event Description * (1 description shown for the event)"
                value={newAlbumDesc}
                onChange={(e) => setNewAlbumDesc(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Create Event Album</span>
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {(config.eventGalleries || []).map((album, idx) => (
              <div
                key={album.id}
                className="p-4 sm:p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold text-blue-900 dark:text-amber-400">
                    Event Album · {album.photos.length} Photos (Last photo appears as Event Cover)
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingPhotosForAlbum === album.id
                          ? 'Uploading...'
                          : '+ Add Photos (Multi)'}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleUploadPhotosToAlbum(album.id, e)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeleteEntireAlbum(album)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Event</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={album.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.eventGalleries || [])];
                        next[idx] = { ...next[idx], title: val };
                        return { ...prev, eventGalleries: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                  />
                  <select
                    value={album.category}
                    onChange={(e) => {
                      const val = e.target.value as Exclude<GalleryCategory, 'All'>;
                      updateConfig((prev) => {
                        const next = [...(prev.eventGalleries || [])];
                        next[idx] = { ...next[idx], category: val };
                        return { ...prev, eventGalleries: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    {CATEGORIES_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={album.eventDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.eventGalleries || [])];
                        next[idx] = { ...next[idx], eventDate: val };
                        return { ...prev, eventGalleries: next };
                      });
                    }}
                    className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>

                <textarea
                  rows={2}
                  value={album.description}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev.eventGalleries || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, eventGalleries: next };
                    });
                  }}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                />

                {album.photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                    {album.photos.map((photo, pIdx) => (
                      <div
                        key={photo.id}
                        className="relative group aspect-[4/3] rounded-xl overflow-hidden bg-slate-900 border border-slate-200 dark:border-slate-700"
                      >
                        <SafeImage
                          src={photo.url}
                          alt={`${album.title} Photo ${pIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleDeleteAlbumPhoto(album.id, photo)}
                          aria-label={`Delete photo ${pIdx + 1}`}
                          className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-600 text-white shadow-md cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </EditableSectionCard>
      )}
    </div>
  );
};
