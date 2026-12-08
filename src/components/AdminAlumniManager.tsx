import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Cpu,
  Database,
  Plus,
  Save,
  Star,
  Stethoscope,
  Trash2,
  Upload
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import { useImageCropper } from '../context/imageCropperCore';
import type { AlumniProfile, RecentYearTopper } from '../data/schoolData';
import { processAndUploadImageToSupabase } from '../utils/imagePipeline';
import { EditableSectionCard } from './EditableSectionCard';
import { SafeImage } from './SafeImage';

interface AdminAlumniManagerProps {
  onToast?: (msg: string) => void;
}

type AlumniAdminTab = 'doctors' | 'engineers' | 'toppers';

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
  const [copiedSql, setCopiedSql] = useState(false);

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

  const notify = (msg: string) => {
    onToast?.(msg);
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const cropped = await requestCroppedImage(file, 'topper', notify);
    if (!cropped) {
      e.target.value = '';
      return;
    }

    notify('Optimizing alumni photo to WebP & saving to preview...');
    try {
      const result = await processAndUploadImageToSupabase(cropped, 'toppers');
      onLoaded(result.publicUrl);
      notify(`Photo ready (${result.optimizedSizeKb} KB WebP). Click Save Changes to persist.`);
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
    await saveConfig(nextConfig);
    resetAlumniForm();
    notify(
      `${category === 'doctors' ? 'Doctor' : 'Engineer'} added${
        entry.topPriority ? ' (Top Priority enabled for Hero slide)' : ''
      } and saved.`
    );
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
    await saveConfig(nextConfig);
    notify(`Added academic year "${trimmed}" (including future years support).`);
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
    await saveConfig(nextConfig);
    setTopperName('');
    setTopperMarks('');
    setTopperDegreeCollege('');
    setTopperDescription('');
    setTopperPhoto('');
    notify(`Added ${entry.name} (${entry.academicYear}) and saved.`);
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
    setSyncingTables(false);
    if (tablesReady) {
      notify('All 3 Supabase tables (alumni_doctors, alumni_engineers, recent_toppers) synced!');
    } else {
      notify(
        `Tables not yet created in Supabase (${error || 'missing'}). Click "Copy 3-Table SQL" and run once in Supabase SQL Editor.`
      );
    }
  };

  const renderAlumniSection = (category: 'doctors' | 'engineers') => {
    const isDoctor = category === 'doctors';
    const items = (isDoctor ? config.alumniDoctors : config.alumniEngineers) || [];
    const listKey = isDoctor ? 'alumniDoctors' : 'alumniEngineers';

    return (
      <EditableSectionCard
        title={isDoctor ? 'Doctors of SRT (Alumni Profiles)' : 'Engineers of SRT (Alumni Profiles)'}
        subtitle="Mark entries as Top Priority to show them automatically in the Hero showcase slide. Edit text freely, then click Save Changes."
        onSaved={onToast}
      >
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
              placeholder={isDoctor ? 'Full Name * (e.g. Dr. Kavin R)' : 'Full Name * (e.g. Harini S)'}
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
              placeholder="Passing Year / Batch (e.g. 2024–2025)"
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
                  onChange={(e) => handlePhotoUpload(e, setNewPhoto)}
                />
              </label>

              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-xs font-bold text-amber-800 dark:text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTopPriority}
                  onChange={(e) => setNewTopPriority(e.target.checked)}
                  className="accent-amber-500 w-3.5 h-3.5"
                />
                <Star className="w-3.5 h-3.5 text-amber-500" />
                <span>Top Priority (Show in Hero Slide)</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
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
                        handlePhotoUpload(e, (url) =>
                          updateConfig((prev) => {
                            const next = [...(prev[listKey] || [])];
                            next[idx] = { ...next[idx], photo: url };
                            return { ...prev, [listKey]: next };
                          })
                        )
                      }
                    />
                  </label>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((prev) => {
                        const next = [...(prev[listKey] || [])];
                        next[idx] = { ...next[idx], topPriority: !next[idx].topPriority };
                        return { ...prev, [listKey]: next };
                      })
                    }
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
                    onClick={() =>
                      updateConfig((prev) => ({
                        ...prev,
                        [listKey]: (prev[listKey] || []).filter((x) => x.id !== item.id)
                      }))
                    }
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
                  placeholder="Marks / Score"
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
      </EditableSectionCard>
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
                Manage Doctors of SRT, Engineers of SRT (with Top Priority Hero selection), and
                Recent 5 Years Toppers with editable future academic years.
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
              <span>{copiedSql ? 'Copied SQL' : 'Copy 3-Table SQL'}</span>
            </button>
            <button
              type="button"
              onClick={handleVerifyAndSyncTables}
              disabled={syncingTables}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{syncingTables ? 'Syncing Tables...' : 'Sync 3 SQL Tables'}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Dedicated Tables:{' '}
            <code className="font-mono text-blue-900 dark:text-amber-400">
              alumni_doctors · alumni_engineers · recent_toppers
            </code>
          </span>
          <span
            className={`px-2 py-0.5 rounded-full font-bold ${
              config.permissions.useDedicatedAlumniTables
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-blue-500/15 text-blue-800 dark:text-blue-300'
            }`}
          >
            {config.permissions.useDedicatedAlumniTables
              ? '3-Table Direct SQL Sync Active'
              : 'Synced via school_config (Click "Sync 3 SQL Tables" after running SQL)'}
          </span>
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
        <EditableSectionCard
          title="Recent 5 Years Toppers & Future Years Editor"
          subtitle="Edit existing 5 academic years, add future years, and manage topper photos, marks, degree & college details."
          onSaved={onToast}
        >
          {/* Editable Academic Years List (supports last 5 + future years) */}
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
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          recentTopperYears: (prev.recentTopperYears || []).filter(
                            (_, i) => i !== yrIdx
                          )
                        }))
                      }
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
                  onChange={(e) => handlePhotoUpload(e, setTopperPhoto)}
                />
              </label>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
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
                          handlePhotoUpload(e, (url) =>
                            updateConfig((prev) => {
                              const next = [...(prev.recentToppers || [])];
                              next[idx] = { ...next[idx], photo: url };
                              return { ...prev, recentToppers: next };
                            })
                          )
                        }
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateConfig((prev) => ({
                        ...prev,
                        recentToppers: (prev.recentToppers || []).filter((x) => x.id !== item.id)
                      }))
                    }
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
        </EditableSectionCard>
      )}
    </div>
  );
};
