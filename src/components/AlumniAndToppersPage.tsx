import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Cpu,
  GraduationCap,
  Stethoscope,
  Trophy,
  BookOpen
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import type { AlumniProfile } from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface AlumniAndToppersPageProps {
  onBackToHome: () => void;
  onApplyForAdmission?: () => void;
}

type ShowcaseSectionTab = 'all' | 'doctors' | 'engineers' | 'toppers';

function sortByPriority(items: AlumniProfile[]): AlumniProfile[] {
  return [...items].sort((a, b) => Number(Boolean(b.topPriority)) - Number(Boolean(a.topPriority)));
}

export const AlumniAndToppersPage: React.FC<AlumniAndToppersPageProps> = ({
  onBackToHome,
  onApplyForAdmission
}) => {
  const { config } = useSchoolConfig();
  const [activeSection, setActiveSection] = useState<ShowcaseSectionTab>('all');
  const [selectedYear, setSelectedYear] = useState<string>('ALL');

  const doctors = sortByPriority(config.alumniDoctors || []);
  const engineers = sortByPriority(config.alumniEngineers || []);
  const years = config.recentTopperYears || [];
  const allRecentToppers = config.recentToppers || [];
  const filteredToppers =
    selectedYear === 'ALL'
      ? allRecentToppers
      : allRecentToppers.filter((t) => t.academicYear === selectedYear);

  const renderAlumniCard = (person: AlumniProfile, roleLabel: 'Doctor of SRT' | 'Engineer of SRT') => {
    const initials = person.name
      .replace(/^(Dr\.|Er\.)\s+/i, '')
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase();

    return (
      <article
        key={person.id}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-amber-500/50 transition-all overflow-hidden flex flex-col"
      >
        <div className="p-5 flex items-start gap-4 border-b border-slate-100 dark:border-slate-800/80">
          <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shrink-0">
            {person.photo ? (
              <SafeImage
                src={person.photo}
                alt={`${person.name} – ${roleLabel} at ${config.name}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-950 to-slate-900 text-amber-300 font-display font-bold text-lg flex items-center justify-center">
                {initials}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400">
                {roleLabel}
              </span>
              {person.topPriority && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                  <Award className="w-3 h-3" />
                  <span>Top Priority</span>
                </span>
              )}
            </div>

            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug break-words">
              {person.name}
            </h3>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-bold">
                Marks: {person.marks}
              </span>
              {person.passingYear && (
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                  Batch {person.passingYear}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
          <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-blue-950 dark:text-amber-300">
            <GraduationCap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="break-words">{person.degreeAndCollege}</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
            {person.description}
          </p>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Hero Banner Strip */}
      <section className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-amber-400" />
              <span>Back to School Website</span>
            </button>

            {onApplyForAdmission && config.permissions.admissionsOpen && (
              <button
                type="button"
                onClick={onApplyForAdmission}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
              >
                <span>{config.buttonLabels?.heroApply || 'Apply for Admission'}</span>
              </button>
            )}
          </div>

          <div className="max-w-3xl space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>Alumni of SRTians &amp; Academic Toppers Showcase</span>
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
              Doctors, Engineers &amp; Recent 5 Years Board Toppers of SRT
            </h1>
            <p className="text-xs sm:text-base text-slate-300 leading-relaxed">
              Celebrating the accomplished alumni of {config.officialRegisteredName || config.name}{' '}
              in Medicine &amp; Engineering alongside our Top Academic Achievers from recent board
              examinations.
            </p>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {[
              { id: 'all', label: 'All Showcase', icon: Trophy },
              { id: 'doctors', label: `Doctors of SRT (${doctors.length})`, icon: Stethoscope },
              { id: 'engineers', label: `Engineers of SRT (${engineers.length})`, icon: Cpu },
              {
                id: 'toppers',
                label: `Recent 5 Years Toppers (${allRecentToppers.length})`,
                icon: BookOpen
              }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeSection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSection(tab.id as ShowcaseSectionTab)}
                  className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
        {/* 1. DOCTORS OF SRT */}
        {(activeSection === 'all' || activeSection === 'doctors') && (
          <section aria-label="Doctors of SRT Alumni" className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Doctors of SRT
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  SRTians pursuing and practicing Medicine across leading Government &amp; Deemed
                  Medical Institutions
                </p>
              </div>
            </div>

            {doctors.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                No Doctor alumni profiles added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {doctors.map((doc) => renderAlumniCard(doc, 'Doctor of SRT'))}
              </div>
            )}
          </section>
        )}

        {/* 2. ENGINEERS OF SRT */}
        {(activeSection === 'all' || activeSection === 'engineers') && (
          <section aria-label="Engineers of SRT Alumni" className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Engineers of SRT
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  SRTians excelling at Premier Engineering Universities, NITs &amp; Technology
                  Institutes
                </p>
              </div>
            </div>

            {engineers.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                No Engineer alumni profiles added yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {engineers.map((eng) => renderAlumniCard(eng, 'Engineer of SRT'))}
              </div>
            )}
          </section>
        )}

        {/* 3. RECENT 5 YEARS TOPPERS (PLUS EDITABLE FUTURE YEARS) */}
        {(activeSection === 'all' || activeSection === 'toppers') && (
          <section aria-label="Recent 5 Years Board Toppers" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-800 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    Recent 5 Years Toppers
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Academic toppers with marks, degree &amp; college placement across recent and
                    upcoming years
                  </p>
                </div>
              </div>

              {/* Filter by Year */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedYear('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selectedYear === 'ALL'
                      ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  All Years
                </button>
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      selectedYear === yr
                        ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>

            {filteredToppers.length === 0 ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                No toppers listed for {selectedYear === 'ALL' ? 'recent years' : selectedYear}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredToppers.map((topper) => {
                  const initials = topper.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((p) => p[0] || '')
                    .join('')
                    .toUpperCase();

                  return (
                    <article
                      key={topper.id}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-amber-500/50 transition-all overflow-hidden flex flex-col"
                    >
                      <div className="p-5 flex items-start gap-4 border-b border-slate-100 dark:border-slate-800/80">
                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-900 border-2 border-amber-400 shrink-0">
                          {topper.photo ? (
                            <SafeImage
                              src={topper.photo}
                              alt={`${topper.name} – ${topper.academicYear} Topper at ${config.name}`}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-blue-950 to-slate-900 text-amber-300 font-display font-bold text-lg flex items-center justify-center">
                              {initials}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                              Year {topper.academicYear}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {topper.grade}
                            </span>
                          </div>

                          <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug break-words">
                            {topper.name}
                          </h3>

                          <div>
                            <span className="inline-block px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                              Marks: {topper.marks}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                        <div className="flex items-start gap-2 text-xs sm:text-sm font-semibold text-blue-950 dark:text-amber-300">
                          <GraduationCap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                          <span className="break-words">{topper.degreeAndCollege}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed break-words">
                          {topper.description}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};
