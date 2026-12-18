import React, { useState, useEffect, useCallback } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Star,
  Stethoscope,
  Trash2,
  Upload
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { useImageCropper } from '../context/imageCropperCore';
import type { AlumniProfile, RecentYearTopper } from '../data/schoolData';
import { deleteImageFromSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';
import { processAndUploadImageToSupabase } from '../utils/imagePipeline';
import { SafeImage } from './SafeImage';

interface AdminAlumniManagerProps {
  onToast?: (msg: string) => void;
}

type AlumniAdminTab = 'doctors' | 'engineers' | 'toppers';

interface AlumniTableStatus {
  alumni_doctors: number | null;
  alumni_engineers: number | null;
  recent_toppers: number | null;
  error: string | null;
  checking: boolean;
}

const ALUMNI_TABLES_SQL = `-- Run once in Supabase Dashboard -> SQL Editor
create table if not exists public.alumni_doctors (
  id text primary key,
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  passing_year text not null default '',
  top_priority boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.alumni_engineers (
  id text primary key,
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  passing_year text not null default '',
  top_priority boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recent_toppers (
  id text primary key,
  academic_year text not null,
  grade text not null default 'Class XII (Higher Secondary)',
  name text not null,
  photo text not null default '',
  marks text not null default '',
  degree_and_college text not null default '',
  description text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.alumni_doctors to anon, authenticated;
grant select, insert, update, delete on public.alumni_engineers to anon, authenticated;
grant select, insert, update, delete on public.recent_toppers to anon, authenticated;

alter table public.alumni_doctors disable row level security;
alter table public.alumni_engineers disable row level security;
alter table public.recent_toppers disable row level security;`;

export const AdminAlumniManager: React.FC<AdminAlumniManagerProps> = ({ onToast }) => {
  const { config, updateConfig, saveConfig, syncAlumniToDedicatedTables } = useSchoolConfig();
  const { requestCroppedImage } = useImageCropper();

  const [activeTab, setActiveTab] = useState<AlumniAdminTab>('doctors');
  const [syncingTables, setSyncingTables] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [tableStatus, setTableStatus] = useState<AlumniTableStatus>({
    alumni_doctors: null,
    alumni_engineers: null,
    recent_toppers: null,
    error: null,
    checking: isSupabaseConfigured
  });

  // Add Doctor / Engineer draft state
  const [newName, setNewName] = useState('');
  const [newMarks, setNewMarks] = useState('');
  const [newDegreeCollege, setNewDegreeCollege] = useState('');
  const [newPassingYear, setNewPassingYear] = useState('2024–2025');
  const [newDescription, setNewDescription] = useState('');
  const [newPhoto, setNewPhoto] = useState('');
  const [newTopPriority, setNewTopPriority] = useState(true);

  // Recent 5 Years + Future Years editing & Add Topper draft state
  const yearsList = config.recentTopperYears || [];
  const [newYearInput, setNewYearInput] = useState('');
  const [topperYear, setTopperYear] = useState(() => yearsList[0] || '2025–2026');
  const [topperGrade, setTopperGrade] = useState('Class XII (Higher Secondary)');
  const [topperName, setTopperName] = useState('');
  const [topperMarks, setTopperMarks] = useState('');
  const [topperDegreeCollege, setTopperDegreeCollege] = useState('');
  const [topperDescription, setTopperDescription] = useState('');
  const [topperPhoto, setTopperPhoto] = useState('');

  const notify = useCallback((msg: string) => onToast?.(msg), [onToast]);

  const checkLiveAlumniTables = useCallback(async () => {
    if (!supabase) {
      setTableStatus({
        alumni_doctors: null,
        alumni_engineers: null,
        recent_toppers: null,
        error: 'Supabase is not configured.',
        checking: false
      });
      return null;
    }

    setTableStatus((prev) => ({ ...prev, checking: true, error: null }));
    const [docRes, engRes, topRes] = await Promise.all([
      supabase.from('alumni_doctors').select('id', { count: 'exact', head: true }),
      supabase.from('alumni_engineers').select('id', { count: 'exact', head: true }),
      supabase.from('recent_toppers').select('id', { count: 'exact', head: true })
    ]);

    const firstErr = docRes.error || engRes.error || topRes.error;
    const status: AlumniTableStatus = {
      alumni_doctors: docRes.error ? null : (docRes.count ?? 0),
      alumni_engineers: engRes.error ? null : (engRes.count ?? 0),
      recent_toppers: topRes.error ? null : (topRes.count ?? 0),
      error: firstErr ? firstErr.message : null,
      checking: false
    };
    setTableStatus(status);
    return status;
  }, []);

  // Verify DB tables on mount & auto-sync once if any table exists with 0 rows while config has records
  useEffect(() => {
    let active = true;
    (async () => {
      const counts = await checkLiveAlumniTables();
      if (!active || !counts || counts.error) return;

      const needsInitialSync =
        (counts.alumni_doctors === 0 && (config.alumniDoctors?.length || 0) > 0) ||
        (counts.alumni_engineers === 0 && (config.alumniEngineers?.length || 0) > 0) ||
        (counts.recent_toppers === 0 && (config.recentToppers?.length || 0) > 0) ||
        !config.permissions?.useDedicatedAlumniTables;

      if (needsInitialSync) {
        await syncAlumniToDedicatedTables();
        if (active) {
          await checkLiveAlumniTables();
        }
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistAndRefresh = async (nextConfig: typeof config, successMsg: string) => {
    setSavingEdits(true);
    const { error } = await saveConfig(nextConfig);
    await checkLiveAlumniTables();
    setSavingEdits(false);
    if (error) {
      notify(`Save failed: ${error}`);
      return false;
    }
    notify(successMsg);
    return true;
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (url: string) => Promise<void> | void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const cropped = await requestCroppedImage(file, 'topper', notify);
    if (!cropped) {
      e.target.value = '';
      return;
    }

    notify('Optimizing photo to WebP & saving to Supabase...');
    try {
      const result = await processAndUploadImageToSupabase(cropped, 'toppers');
      await onLoaded(result.publicUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const resetAlumniForm = () => {
    setNewName('');
    setNewMarks('');
    setNewDegreeCollege('');
    setNewDescription('');
    setNewPhoto('');
    setNewTopPriority(true);
  };

  const handleAddAlumni = async (category: 'doctors' | 'engineers', e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDegreeCollege.trim()) {
      notify('Please enter Name and Degree with College Name.');
      return;
    }

    const entry: AlumniProfile = {
      id: `${category === 'doctors' ? 'doc' : 'eng'}-${Date.now()}`,
      name: newName.trim(),
      photo: newPhoto,
      marks: newMarks.trim() || 'Merit Distinction',
      degreeAndCollege: newDegreeCollege.trim(),
      description: newDescription.trim() || 'Distinguished alumnus of SRT Universal School.',
      passingYear: newPassingYear.trim() || '2024–2025',
      topPriority: newTopPriority
    };

    const nextConfig = {
      ...config,
      alumniDoctors:
        category === 'doctors' ? [entry, ...(config.alumniDoctors || [])] : config.alumniDoctors,
      alumniEngineers:
        category === 'engineers'
          ? [entry, ...(config.alumniEngineers || [])]
          : config.alumniEngineers
    };

    updateConfig(() => nextConfig);
    const ok = await persistAndRefresh(
      nextConfig,
      `${category === 'doctors' ? 'Doctor' : 'Engineer'} added and saved to Supabase table!`
    );
    if (ok) {
      resetAlumniForm();
    }
  };

  const handleAddYear = async () => {
    const trimmed = newYearInput.trim();
    if (!trimmed) return;
    if (yearsList.includes(trimmed)) {
      notify(`Year ${trimmed} already exists.`);
      return;
    }
    const nextYears = [trimmed, ...yearsList];
    const nextConfig = { ...config, recentTopperYears: nextYears };
    updateConfig(() => nextConfig);
    setTopperYear(trimmed);
    setNewYearInput('');
    await persistAndRefresh(nextConfig, `Added academic year "${trimmed}" and saved.`);
  };

  const handleAddRecentTopper = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topperName.trim() || !topperMarks.trim() || !topperDegreeCollege.trim()) {
      notify('Enter Student Name, Marks, and Degree with College Name.');
      return;
    }

    const entry: RecentYearTopper = {
      id: `rtop-${Date.now()}`,
      academicYear: topperYear || yearsList[0] || '2025–2026',
      grade: topperGrade.trim() || 'Class XII (Higher Secondary)',
      name: topperName.trim(),
      photo: topperPhoto,
      marks: topperMarks.trim(),
      degreeAndCollege: topperDegreeCollege.trim(),
      description: topperDescription.trim() || 'Recent board exam merit topper of SRT Universal School.'
    };

    const nextConfig = {
      ...config,
      recentToppers: [entry, ...(config.recentToppers || [])]
    };

    updateConfig(() => nextConfig);
    const ok = await persistAndRefresh(
      nextConfig,
      `Added ${entry.name} (${entry.academicYear}) to recent_toppers table!`
    );
    if (ok) {
      setTopperName('');
      setTopperMarks('');
      setTopperDegreeCollege('');
      setTopperDescription('');
      setTopperPhoto('');
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(ALUMNI_TABLES_SQL);
      setCopiedSql(true);
      notify('Copied 3-table Supabase SQL migration to clipboard.');
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      notify('Copy failed. Check supabase/migrations/20261208_alumni_doctors_engineers_toppers.sql.');
    }
  };

  const handleVerifyAndSyncTables = async () => {
    setSyncingTables(true);
    const { error, tablesReady } = await syncAlumniToDedicatedTables();
    await checkLiveAlumniTables();
    setSyncingTables(false);
    if (tablesReady) {
      notify('All 3 Supabase tables (alumni_doctors, alumni_engineers, recent_toppers) synced!');
    } else {
      notify(
        `Tables not yet created in Supabase (${error || 'missing'}). Click "Copy 3-Table SQL" and run once in Supabase SQL Editor.`
      );
    }
  };

  const renderSaveBar = (label: string) => (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
      <span className="text-xs text-slate-500 dark:text-slate-400">
        Photo uploads, Top Priority toggles, Additions &amp; Deletions auto-save immediately to Supabase. Click Save after editing text fields.
      </span>
      <button
        type="button"
        disabled={savingEdits}
        onClick={() => persistAndRefresh(config, `${label} saved to Supabase!`)}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
      >
        {savingEdits ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
        <span>{savingEdits ? 'Saving...' : `Save ${label}`}</span>
      </button>
    </div>
  );

  const renderAlumniSection = (category: 'doctors' | 'engineers') => {
    const isDoctor = category === 'doctors';
    const items = (isDoctor ? config.alumniDoctors : config.alumniEngineers) || [];
    const listKey = isDoctor ? 'alumniDoctors' : 'alumniEngineers';

    return (
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {isDoctor ? 'Doctors of SRT (Alumni Profiles)' : 'Engineers of SRT (Alumni Profiles)'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unlocked for instant photo upload, Hero Top Priority toggles, adding, and inline editing. Stored directly in `{isDoctor ? 'alumni_doctors' : 'alumni_engineers'}`.
            </p>
          </div>
          {savingEdits && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving...</span>
            </span>
          )}
        </div>

        {/* Add New Form */}
        <form
          onSubmit={(e) => handleAddAlumni(category, e)}
          className="p-3.5 sm:p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
        >
          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
            + Add {isDoctor ? 'Doctor of SRT' : 'Engineer of SRT'}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder={isDoctor ? 'Full Name * (e.g. Dr. Kavin R)' : 'Full Name * (e.g. Er. Aravind S)'}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              placeholder="Marks * (e.g. 596/600 · NEET 672)"
              value={newMarks}
              onChange={(e) => setNewMarks(e.target.value)}
              className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              placeholder="Degree & College Name *"
              value={newDegreeCollege}
              onChange={(e) => setNewDegreeCollege(e.target.value)}
              className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              placeholder="Batch / Passing Year (e.g. 2023–2024)"
              value={newPassingYear}
              onChange={(e) => setNewPassingYear(e.target.value)}
              className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
          </div>

          <input
            type="text"
            placeholder="Short Description / Highlight"
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-950 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{newPhoto ? 'Photo Ready ✓' : 'Upload Profile Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handlePhotoUpload(e, (url) => {
                      setNewPhoto(url);
                      notify('Photo ready! Fill name/marks and click + Add.');
                    })
                  }
                />
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTopPriority}
                  onChange={(e) => setNewTopPriority(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 rounded"
                />
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>Top Priority (Show in Hero Slide)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={savingEdits}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>Add {isDoctor ? 'Doctor' : 'Engineer'}</span>
            </button>
          </div>
        </form>

        {/* Editable List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className={`p-4 rounded-xl bg-white dark:bg-slate-900 border space-y-3 min-w-0 ${
                item.topPriority
                  ? 'border-amber-500/60 ring-1 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {item.photo ? (
                    <SafeImage
                      src={item.photo}
                      alt={item.name}
                      className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-blue-950 text-amber-300 text-xs font-bold flex items-center justify-center border border-amber-400/60 shrink-0">
                      {item.name
                        .replace(/^(Dr\.|Er\.)\s+/i, '')
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0] || '')
                        .join('')
                        .toUpperCase()}
                    </div>
                  )}

                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>{item.photo ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handlePhotoUpload(e, async (url) => {
                          const prevPhoto = item.photo;
                          const nextList = [...(config[listKey] || [])];
                          nextList[idx] = { ...nextList[idx], photo: url };
                          const nextConfig = { ...config, [listKey]: nextList };
                          updateConfig(() => nextConfig);
                          if (prevPhoto && prevPhoto !== url) {
                            void deleteImageFromSupabase(prevPhoto);
                          }
                          await persistAndRefresh(
                            nextConfig,
                            `Saved ${item.name}'s photo to Hero & Supabase!`
                          );
                        })
                      }
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextList = [...(config[listKey] || [])];
                      nextList[idx] = { ...nextList[idx], topPriority: !nextList[idx].topPriority };
                      const nextConfig = { ...config, [listKey]: nextList };
                      updateConfig(() => nextConfig);
                      await persistAndRefresh(
                        nextConfig,
                        `${item.name} Top Priority updated in Supabase!`
                      );
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      item.topPriority
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Star className={`w-3 h-3 ${item.topPriority ? 'fill-current' : ''}`} />
                    <span>{item.topPriority ? 'Top Priority' : 'Normal'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      if (item.photo) {
                        void deleteImageFromSupabase(item.photo);
                      }
                      const nextConfig = {
                        ...config,
                        [listKey]: (config[listKey] || []).filter((x) => x.id !== item.id)
                      };
                      updateConfig(() => nextConfig);
                      await persistAndRefresh(
                        nextConfig,
                        `Removed ${item.name} from website & database.`
                      );
                    }}
                    aria-label={`Delete ${item.name}`}
                    className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={item.name}
                  placeholder="Full Name"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev[listKey] || [])];
                      next[idx] = { ...next[idx], name: val };
                      return { ...prev, [listKey]: next };
                    });
                  }}
                  className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                />
                <input
                  type="text"
                  value={item.marks}
                  placeholder="Marks & Rank"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev[listKey] || [])];
                      next[idx] = { ...next[idx], marks: val };
                      return { ...prev, [listKey]: next };
                    });
                  }}
                  className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={item.degreeAndCollege}
                  placeholder="Degree & College Name"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev[listKey] || [])];
                      next[idx] = { ...next[idx], degreeAndCollege: val };
                      return { ...prev, [listKey]: next };
                    });
                  }}
                  className="sm:col-span-2 w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                />
                <input
                  type="text"
                  value={item.passingYear}
                  placeholder="Batch / Year"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev[listKey] || [])];
                      next[idx] = { ...next[idx], passingYear: val };
                      return { ...prev, [listKey]: next };
                    });
                  }}
                  className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <textarea
                rows={2}
                value={item.description}
                placeholder="Description"
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => {
                    const next = [...(prev[listKey] || [])];
                    next[idx] = { ...next[idx], description: val };
                    return { ...prev, [listKey]: next };
                  });
                }}
                className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
          ))}
        </div>

        {renderSaveBar(isDoctor ? 'Doctors of SRT' : 'Engineers of SRT')}
      </section>
    );
  };

  return (
    <div className="space-y-6 min-w-0 w-full max-w-full">
      {/* Top Alumni Control Header & Database Tables Bar */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-500/35 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-white break-words">
                Alumni of SRTians &amp; Recent 5 Years Toppers Manager
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 break-words">
                Photos, Top Priority toggles, Additions &amp; Deletions auto-save immediately to your 3 Supabase tables (`alumni_doctors`, `alumni_engineers`, `recent_toppers`) and reflect live on Hero.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!tableStatus.checking &&
              (tableStatus.alumni_doctors === null ||
                tableStatus.alumni_engineers === null ||
                tableStatus.recent_toppers === null) && (
                <button
                  type="button"
                  onClick={handleCopySql}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                >
                  {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedSql ? 'Copied SQL' : 'Copy Table SQL'}</span>
                </button>
              )}
            <button
              type="button"
              onClick={handleVerifyAndSyncTables}
              disabled={syncingTables}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {syncingTables ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Database className="w-3.5 h-3.5" />
              )}
              <span>{syncingTables ? 'Syncing...' : 'Sync Database'}</span>
            </button>
          </div>
        </div>

        {/* Live 3-Table Connectivity & Row Counts */}
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
            Live DB Tables:
          </span>
          {(
            [
              { name: 'alumni_doctors', count: tableStatus.alumni_doctors },
              { name: 'alumni_engineers', count: tableStatus.alumni_engineers },
              { name: 'recent_toppers', count: tableStatus.recent_toppers }
            ] as const
          ).map((tbl) => (
            <span
              key={tbl.name}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-semibold border ${
                tbl.count !== null
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>
                {tbl.name}: {tbl.count !== null ? `${tbl.count} stored` : tableStatus.checking ? 'Checking...' : 'Not Connected'}
              </span>
            </span>
          ))}
          {tableStatus.error && (
            <span className="text-red-600 dark:text-red-400 font-medium">
              ({tableStatus.error})
            </span>
          )}
        </div>

        {/* Category Switcher */}
        <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2">
          {[
            {
              id: 'doctors',
              label: `Doctors of SRT (${(config.alumniDoctors || []).length})`,
              icon: Stethoscope
            },
            {
              id: 'engineers',
              label: `Engineers of SRT (${(config.alumniEngineers || []).length})`,
              icon: Cpu
            },
            {
              id: 'toppers',
              label: `Recent 5 Years Toppers (${(config.recentToppers || []).length})`,
              icon: BookOpen
            }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as AlumniAdminTab)}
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

      {activeTab === 'doctors' && renderAlumniSection('doctors')}
      {activeTab === 'engineers' && renderAlumniSection('engineers')}

      {activeTab === 'toppers' && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Recent 5 Years Toppers &amp; Future Years Editor
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit academic years, add future years, upload topper photos (auto-saved immediately), and store cleanly in `recent_toppers`.
              </p>
            </div>
          </div>

          {/* Editable Academic Years List */}
          <div className="p-3.5 sm:p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Editable Academic Years (Recent 5 Years &amp; Future Years)
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="Add Year (e.g. 2026–2027)"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  className="flex-1 sm:w-44 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddYear}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Year</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {yearsList.map((yr, yrIdx) => (
                <div key={`${yrIdx}-${yr}`} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={yr}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.recentTopperYears || [])];
                        next[yrIdx] = val;
                        return { ...prev, recentTopperYears: next };
                      });
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  />
                  {yearsList.length > 1 && (
                    <button
                      type="button"
                      onClick={async () => {
                        const nextConfig = {
                          ...config,
                          recentTopperYears: (config.recentTopperYears || []).filter(
                            (_, i) => i !== yrIdx
                          )
                        };
                        updateConfig(() => nextConfig);
                        await persistAndRefresh(nextConfig, `Removed year ${yr} and saved.`);
                      }}
                      aria-label={`Remove year ${yr}`}
                      className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Add New Recent Topper Form */}
          <form
            onSubmit={handleAddRecentTopper}
            className="p-3.5 sm:p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
              + Add Topper for Recent / Future Year
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={topperYear}
                onChange={(e) => setTopperYear(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                {yearsList.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Student Name *"
                value={topperName}
                onChange={(e) => setTopperName(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Marks * (e.g. 596 / 600 (99.3%))"
                value={topperMarks}
                onChange={(e) => setTopperMarks(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <select
                value={topperGrade}
                onChange={(e) => setTopperGrade(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                <option value="Class XII (12th)">Class XII (12th)</option>
                <option value="Class X (10th)">Class X (10th)</option>
                <option value="Class XII (Bio-Math)">Class XII (Bio-Math)</option>
                <option value="Class XII (CS-Math)">Class XII (CS-Math)</option>
                <option value="Class XII (Commerce)">Class XII (Commerce)</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Degree & College Name *"
                value={topperDegreeCollege}
                onChange={(e) => setTopperDegreeCollege(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
              <input
                type="text"
                placeholder="Short Description / Subject Centums"
                value={topperDescription}
                onChange={(e) => setTopperDescription(e.target.value)}
                className="w-full min-w-0 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-950 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{topperPhoto ? 'Photo Ready ✓' : 'Upload Topper Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handlePhotoUpload(e, (url) => {
                      setTopperPhoto(url);
                      notify('Topper photo ready! Click Add Recent Topper to save.');
                    })
                  }
                />
              </label>

              <button
                type="submit"
                disabled={savingEdits}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Plus className="w-4 h-4" />
                <span>Add Recent Topper</span>
              </button>
            </div>
          </form>

          {/* Editable Toppers Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(config.recentToppers || []).map((item, idx) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    {item.photo ? (
                      <SafeImage
                        src={item.photo}
                        alt={item.name}
                        className="w-12 h-12 rounded-xl object-cover border-2 border-amber-400 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-950 text-amber-300 text-xs font-bold flex items-center justify-center border border-amber-400/60 shrink-0">
                        {item.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0] || '')
                          .join('')
                          .toUpperCase()}
                      </div>
                    )}

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{item.photo ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handlePhotoUpload(e, async (url) => {
                            const prevPhoto = item.photo;
                            const nextList = [...(config.recentToppers || [])];
                            nextList[idx] = { ...nextList[idx], photo: url };
                            const nextConfig = { ...config, recentToppers: nextList };
                            updateConfig(() => nextConfig);
                            if (prevPhoto && prevPhoto !== url) {
                              void deleteImageFromSupabase(prevPhoto);
                            }
                            await persistAndRefresh(
                              nextConfig,
                              `Saved ${item.name}'s photo to Supabase!`
                            );
                          })
                        }
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      if (item.photo) {
                        void deleteImageFromSupabase(item.photo);
                      }
                      const nextConfig = {
                        ...config,
                        recentToppers: (config.recentToppers || []).filter((x) => x.id !== item.id)
                      };
                      updateConfig(() => nextConfig);
                      await persistAndRefresh(
                        nextConfig,
                        `Removed ${item.name} from website & database.`
                      );
                    }}
                    aria-label={`Delete ${item.name}`}
                    className="p-1.5 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={item.academicYear}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.recentToppers || [])];
                        next[idx] = { ...next[idx], academicYear: val };
                        return { ...prev, recentToppers: next };
                      });
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    {!yearsList.includes(item.academicYear) && (
                      <option value={item.academicYear}>{item.academicYear}</option>
                    )}
                    {yearsList.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={item.grade}
                    placeholder="Grade / Stream"
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.recentToppers || [])];
                        next[idx] = { ...next[idx], grade: val };
                        return { ...prev, recentToppers: next };
                      });
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={item.name}
                    placeholder="Student Name"
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.recentToppers || [])];
                        next[idx] = { ...next[idx], name: val };
                        return { ...prev, recentToppers: next };
                      });
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={item.marks}
                    placeholder="Marks"
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const next = [...(prev.recentToppers || [])];
                        next[idx] = { ...next[idx], marks: val };
                        return { ...prev, recentToppers: next };
                      });
                    }}
                    className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>

                <input
                  type="text"
                  value={item.degreeAndCollege}
                  placeholder="Degree & College Name"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev.recentToppers || [])];
                      next[idx] = { ...next[idx], degreeAndCollege: val };
                      return { ...prev, recentToppers: next };
                    });
                  }}
                  className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                />

                <textarea
                  rows={2}
                  value={item.description}
                  placeholder="Description"
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const next = [...(prev.recentToppers || [])];
                      next[idx] = { ...next[idx], description: val };
                      return { ...prev, recentToppers: next };
                    });
                  }}
                  className="w-full min-w-0 px-2.5 py-1.5 rounded bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>
            ))}
          </div>

          {renderSaveBar('Recent Toppers')}
        </section>
      )}
    </div>
  );
};
