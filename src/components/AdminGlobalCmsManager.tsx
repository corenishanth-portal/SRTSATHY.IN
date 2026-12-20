import React, { useState, useMemo } from 'react';
import {
  Building2,
  Globe,
  LayoutGrid,
  Loader2,
  Phone,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Tag,
  Upload
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  SCHOOL_CONFIG,
  AD_DESTINATION_OPTIONS,
  BANNER_STYLE_OPTIONS,
  type AnnouncementBannerDestination,
  type AnnouncementBannerStyle,
  type GlobalCmsNavLabels,
  type GlobalCmsSectionCopy,
  type GlobalCmsSeoConfig,
  type SiteButtonLabels
} from '../data/schoolData';
import { processAndUploadImageToSupabase } from '../utils/imagePipeline';
import { parseGoogleMapsInput } from '../utils/schoolUtils';

interface AdminGlobalCmsManagerProps {
  onToast?: (msg: string) => void;
}

type CmsCategory = 'all' | 'branding' | 'labels' | 'copy' | 'contact' | 'seo';

export const AdminGlobalCmsManager: React.FC<AdminGlobalCmsManagerProps> = ({ onToast }) => {
  const { config, updateConfig, saveConfig } = useSchoolConfig();
  const [activeCategory, setActiveCategory] = useState<CmsCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const notify = (msg: string) => onToast?.(msg);

  const navLabels = config.globalCms?.navLabels || SCHOOL_CONFIG.globalCms.navLabels;
  const sectionCopy = config.globalCms?.sectionCopy || SCHOOL_CONFIG.globalCms.sectionCopy;
  const seoConfig = config.globalCms?.seo || SCHOOL_CONFIG.globalCms.seo!;
  const buttonLabels = config.buttonLabels || SCHOOL_CONFIG.buttonLabels;

  const q = searchQuery.trim().toLowerCase();
  const matchesSearch = (...parts: string[]) =>
    !q || parts.some((p) => p.toLowerCase().includes(q));

  const handleSaveAll = async () => {
    setSaving(true);
    const { error } = await saveConfig();
    setSaving(false);
    if (error) {
      notify(`Global CMS save failed: ${error}`);
      return;
    }
    notify('Centralized Global CMS changes saved & published across all website pages!');
  };

  const handleResetCmsDefaults = async () => {
    const nextConfig = {
      ...config,
      buttonLabels: { ...SCHOOL_CONFIG.buttonLabels },
      globalCms: {
        navLabels: { ...SCHOOL_CONFIG.globalCms.navLabels },
        sectionCopy: { ...SCHOOL_CONFIG.globalCms.sectionCopy }
      }
    };
    updateConfig(() => nextConfig);
    await saveConfig(nextConfig);
    notify('Reset Global CMS navigation labels & shared section copy to official defaults.');
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const res = await processAndUploadImageToSupabase(file, 'logo');
      const nextConfig = { ...config, logo: res.publicUrl };
      updateConfig(() => nextConfig);
      await saveConfig(nextConfig);
      notify('Global School Logo updated across Navbar, Footer, Modals & Admission Forms.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Logo upload failed.');
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const updateNavLabel = (key: keyof GlobalCmsNavLabels, val: string) => {
    updateConfig((prev) => ({
      ...prev,
      globalCms: {
        navLabels: {
          ...(prev.globalCms?.navLabels || SCHOOL_CONFIG.globalCms.navLabels),
          [key]: val
        },
        sectionCopy: prev.globalCms?.sectionCopy || SCHOOL_CONFIG.globalCms.sectionCopy
      }
    }));
  };

  const updateSectionCopy = (key: keyof GlobalCmsSectionCopy, val: string) => {
    updateConfig((prev) => ({
      ...prev,
      globalCms: {
        navLabels: prev.globalCms?.navLabels || SCHOOL_CONFIG.globalCms.navLabels,
        sectionCopy: {
          ...(prev.globalCms?.sectionCopy || SCHOOL_CONFIG.globalCms.sectionCopy),
          [key]: val
        }
      }
    }));
  };

  const updateButtonLabel = (key: keyof SiteButtonLabels, val: string) => {
    updateConfig((prev) => ({
      ...prev,
      buttonLabels: {
        ...(prev.buttonLabels || SCHOOL_CONFIG.buttonLabels),
        [key]: val
      }
    }));
  };

  const updateSeoField = (key: keyof GlobalCmsSeoConfig, val: string) => {
    updateConfig((prev) => ({
      ...prev,
      globalCms: {
        navLabels: prev.globalCms?.navLabels || SCHOOL_CONFIG.globalCms.navLabels,
        sectionCopy: prev.globalCms?.sectionCopy || SCHOOL_CONFIG.globalCms.sectionCopy,
        seo: {
          ...(prev.globalCms?.seo || SCHOOL_CONFIG.globalCms.seo!),
          [key]: val
        }
      }
    }));
  };

  const showBranding = activeCategory === 'all' || activeCategory === 'branding';
  const showLabels = activeCategory === 'all' || activeCategory === 'labels';
  const showCopy = activeCategory === 'all' || activeCategory === 'copy';
  const showContact = activeCategory === 'all' || activeCategory === 'contact';
  const showSeo = activeCategory === 'all' || activeCategory === 'seo';

  const navFields: { key: keyof GlobalCmsNavLabels; label: string; scope: string }[] = [
    { key: 'about', label: 'About Link', scope: 'Navbar · Footer Quick Links' },
    { key: 'admissions', label: 'Admissions Link', scope: 'Navbar · Footer Quick Links' },
    { key: 'academics', label: 'Academics Link', scope: 'Navbar · Footer Quick Links' },
    { key: 'alumni', label: 'Alumni Link', scope: 'Navbar' },
    { key: 'gallery', label: 'Gallery Link', scope: 'Navbar · Footer Quick Links' },
    { key: 'contact', label: 'Contact Link', scope: 'Navbar' }
  ];

  const buttonFields: { key: keyof SiteButtonLabels; label: string; scope: string }[] = [
    { key: 'navApply', label: 'Navbar Apply Button', scope: 'Sticky Header' },
    { key: 'navAdmissionsInfo', label: 'Navbar Admissions Info', scope: 'Sticky Header' },
    { key: 'navHighlightsAd', label: 'Navbar Highlights Ad', scope: 'Sticky Header' },
    { key: 'heroApply', label: 'Hero Primary CTA', scope: 'Hero Banner' },
    { key: 'heroAdmissionsClosed', label: 'Hero Closed CTA', scope: 'Hero Banner' },
    { key: 'heroContactUs', label: 'Hero Secondary CTA', scope: 'Hero Banner' },
    { key: 'heroNextAd', label: 'Hero Ad Button', scope: 'Hero Banner' },
    { key: 'admissionsApplyFullPage', label: 'Admissions Full Page CTA', scope: 'Admissions Section' },
    { key: 'admissionsDownloadProspectus', label: 'Prospectus PDF Button', scope: 'Admissions Section' },
    { key: 'admissionsDownloadForm', label: 'Application PDF Button', scope: 'Admissions Section' }
  ];

  const copyFields: {
    key: keyof GlobalCmsSectionCopy;
    label: string;
    scope: string;
    multiline?: boolean;
  }[] = [
    { key: 'campusTourBadge', label: 'Campus Showcase Tour Badge', scope: 'About & Campus Video Theater' },
    { key: 'whyChooseEyebrow', label: 'Why Choose Eyebrow', scope: 'Why Choose Section' },
    { key: 'whyChooseTitle', label: 'Why Choose Title', scope: 'Why Choose Section' },
    { key: 'whyChooseSubtitle', label: 'Why Choose Subtitle', scope: 'Why Choose Section', multiline: true },
    { key: 'admissionsTitle', label: 'Admissions Section Title', scope: 'Admissions Section' },
    { key: 'academicsEyebrow', label: 'Academics Eyebrow', scope: 'Academics & Facilities' },
    { key: 'academicsTitle', label: 'Academics Section Title', scope: 'Academics & Facilities' },
    { key: 'academicsSubtitle', label: 'Academics Subtitle', scope: 'Academics & Facilities', multiline: true },
    { key: 'galleryEyebrow', label: 'Gallery Eyebrow', scope: 'Events & Photo Gallery' },
    { key: 'galleryTitle', label: 'Gallery Section Title', scope: 'Events & Photo Gallery' },
    { key: 'gallerySubtitle', label: 'Gallery Subtitle', scope: 'Events & Photo Gallery', multiline: true },
    { key: 'viewPhotosButton', label: 'View Photos Button Label', scope: 'Event Gallery Cards' },
    { key: 'backToGalleryButton', label: 'Back to Campus Gallery Button', scope: 'Dedicated Event Gallery Page' },
    { key: 'upcomingEventsEyebrow', label: 'Upcoming Events Eyebrow', scope: 'Gallery Calendar Strip' },
    { key: 'upcomingEventsTitle', label: 'Upcoming Events Title', scope: 'Gallery Calendar Strip' },
    { key: 'achievementsEyebrow', label: 'Achievements Eyebrow', scope: 'Achievements & Toppers' },
    { key: 'achievementsTitle', label: 'Achievements Title', scope: 'Achievements & Toppers' },
    { key: 'achievementsSubtitle', label: 'Achievements Subtitle', scope: 'Achievements & Toppers', multiline: true },
    { key: 'alumniPageTitle', label: 'Alumni Directory Page Title', scope: 'Dedicated Alumni & Toppers Page' },
    { key: 'alumniPageSubtitle', label: 'Alumni Directory Subtitle', scope: 'Dedicated Alumni & Toppers Page', multiline: true },
    { key: 'applyPageTitle', label: 'Apply Admission Page Title', scope: 'Online Admission Application Page' },
    { key: 'applyPageSubtitle', label: 'Apply Admission Subtitle', scope: 'Online Admission Application Page', multiline: true },
    { key: 'backToHomeButton', label: 'Back to Home / Website Button', scope: 'Alumni Page · Apply Page' },
    { key: 'contactEyebrow', label: 'Contact Section Eyebrow', scope: 'Contact Section' },
    { key: 'contactSubtitle', label: 'Contact Section Subtitle', scope: 'Contact Section', multiline: true },
    { key: 'footerQuickLinksTitle', label: 'Footer Quick Links Heading', scope: 'Global Footer' },
    { key: 'footerContactTitle', label: 'Footer Contact Heading', scope: 'Global Footer' },
    { key: 'footerFollowTitle', label: 'Footer Follow Us Heading', scope: 'Global Footer' },
    { key: 'footerFollowDescription', label: 'Footer Follow Us Text', scope: 'Global Footer', multiline: true },
    { key: 'footerCopyrightNote', label: 'Footer Copyright Suffix', scope: 'Global Footer' }
  ];

  const totalManagedFields = useMemo(
    () => 12 + navFields.length + buttonFields.length + copyFields.length + 12,
    [navFields.length, buttonFields.length, copyFields.length]
  );

  return (
    <div id="admin-global-cms" className="space-y-5 min-w-0 w-full max-w-full">
      {/* Global CMS Header Bar */}
      <div className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border-2 border-blue-900/20 dark:border-amber-500/35 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-950 dark:bg-amber-500 text-amber-400 dark:text-slate-950 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-white">
                Centralized Global Content Management System (Global CMS)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Single source of truth for {totalManagedFields}+ shared branding, navigation, labels, section copy, and contact fields. Updating any item here updates every matching page across the website.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleResetCmsDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Labels/Copy</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Publishing...' : 'Publish All Global CMS Changes'}</span>
            </button>
          </div>
        </div>

        {/* Category Filters & Live Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'All Global Fields', icon: LayoutGrid },
              { id: 'branding', label: '1. School Branding', icon: Building2 },
              { id: 'labels', label: '2. Nav & Buttons', icon: Tag },
              { id: 'copy', label: '3. Multi-Page Copy', icon: Sparkles },
              { id: 'contact', label: '4. Contact & Socials', icon: Phone },
              { id: 'seo', label: '5. SEO & Social Preview', icon: Globe }
            ].map((cat) => {
              const Icon = cat.icon;
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id as CmsCategory)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any label, title, page..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
          </div>
        </div>
      </div>

      {/* 1. SHARED BRANDING & SCHOOL IDENTITY */}
      {showBranding && (
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                1. Shared School Branding &amp; Institutional Identity
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Updates Navbar, Hero, About, Admissions PDFs/Forms, Alumni Page, Event Gallery, Browser Titles, and Footer simultaneously.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <img
              src={config.logo}
              alt={config.name}
              className="w-14 h-14 rounded-full object-contain bg-white border-2 border-amber-400 shrink-0"
            />
            <div className="flex-1 min-w-[200px]">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Global School Logo
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Reflected in Header, Footer, Application Form, and Modals
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingLogo ? 'Uploading...' : 'Change Logo (WebP)'}</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'name', label: 'School Short Brand Name', scope: 'Navbar · Footer · Titles · Forms' },
              { key: 'officialRegisteredName', label: 'Official Registered Name', scope: 'About · Prospectus PDF · Footer' },
              { key: 'academicYear', label: 'Active Academic Year', scope: 'Ticker · Admissions · Forms · Footer' },
              { key: 'tagline', label: 'School Tagline', scope: 'Hero · Footer · Prospectus' },
              { key: 'udiseCode', label: 'UDISE Code', scope: 'About · Prospectus · Application PDF' },
              { key: 'establishedYear', label: 'Established Year', scope: 'About · Prospectus' },
              { key: 'boardAndMedium', label: 'Board & Medium', scope: 'Admissions · Footer · PDF' },
              { key: 'classesOffered', label: 'Classes Offered', scope: 'Admissions · Footer · PDF' },
              { key: 'studentTeacherRatio', label: 'Student–Teacher Ratio', scope: 'Hero · About · Facilities · PDFs' },
              { key: 'affiliationCode', label: 'Affiliation / Reg. Line', scope: 'About · Footer' }
            ]
              .filter((f) => matchesSearch(f.label, f.scope, String(config[f.key as keyof typeof config] || '')))
              .map((field) => (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {field.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {field.scope}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={String(config[field.key as keyof typeof config] || '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => ({ ...prev, [field.key]: val }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}
          </div>

          {/* Synchronized Institutional Statistics Numbers */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Auto-Synced Campus Statistics &amp; Counts
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Updating any number below automatically updates About Highlights, Hero Badges, Academics &amp; Facilities (Classrooms &amp; Tech), Why Choose SRT, and FAQs on Save.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(config.statistics || []).map((stat, idx) => (
                <div
                  key={stat.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {stat.label}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      value={stat.value}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        updateConfig((prev) => {
                          const next = [...prev.statistics];
                          next[idx] = { ...next[idx], value: val };
                          return { ...prev, statistics: next };
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold"
                    />
                    <input
                      type="text"
                      value={stat.suffix}
                      onChange={(e) => {
                        const suf = e.target.value;
                        updateConfig((prev) => {
                          const next = [...prev.statistics];
                          next[idx] = { ...next[idx], suffix: suf };
                          return { ...prev, statistics: next };
                        });
                      }}
                      placeholder="+"
                      className="w-12 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono text-center"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2. SHARED NAVIGATION & BUTTON LABELS */}
      {showLabels && (
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              2. Shared Navigation Links &amp; Action Button Labels
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates sticky header links, footer Quick Links, and primary action buttons across all pages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {navFields
              .filter((f) => matchesSearch(f.label, f.scope, navLabels[f.key]))
              .map((f) => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {f.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {f.scope}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={navLabels[f.key]}
                    onChange={(e) => updateNavLabel(f.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}

            {buttonFields
              .filter((f) => matchesSearch(f.label, f.scope, buttonLabels[f.key]))
              .map((f) => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {f.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {f.scope}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={buttonLabels[f.key]}
                    onChange={(e) => updateButtonLabel(f.key, e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Top Banner Open Button Text
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  Shown as: {(config.announcementBanner?.openLabel ?? SCHOOL_CONFIG.announcementBanner.openLabel).replace(/\{\{?\s*year\s*\}?\}/gi, config.academicYear)}
                </span>
              </div>
              <input
                type="text"
                value={config.announcementBanner?.openLabel ?? SCHOOL_CONFIG.announcementBanner.openLabel}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    announcementBanner: {
                      ...(prev.announcementBanner || SCHOOL_CONFIG.announcementBanner),
                      openLabel: val
                    }
                  }));
                }}
                placeholder="e.g. Admissions Open {year}:"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Top Banner Closed Button Text
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  Shown as: {(config.announcementBanner?.closedLabel ?? SCHOOL_CONFIG.announcementBanner.closedLabel).replace(/\{\{?\s*year\s*\}?\}/gi, config.academicYear)}
                </span>
              </div>
              <input
                type="text"
                value={config.announcementBanner?.closedLabel ?? SCHOOL_CONFIG.announcementBanner.closedLabel}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    announcementBanner: {
                      ...(prev.announcementBanner || SCHOOL_CONFIG.announcementBanner),
                      closedLabel: val
                    }
                  }));
                }}
                placeholder="e.g. Admissions Closed:"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Top Banner Destination &amp; Style
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  Top Announcement Bar
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={config.announcementBanner?.target ?? SCHOOL_CONFIG.announcementBanner.target}
                  onChange={(e) => {
                    const val = e.target.value as AnnouncementBannerDestination;
                    updateConfig((prev) => ({
                      ...prev,
                      announcementBanner: {
                        ...(prev.announcementBanner || SCHOOL_CONFIG.announcementBanner),
                        target: val
                      }
                    }));
                  }}
                  className="w-full px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                >
                  <option value="none">Label Only</option>
                  {AD_DESTINATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <select
                  value={config.announcementBanner?.style ?? SCHOOL_CONFIG.announcementBanner.style}
                  onChange={(e) => {
                    const val = e.target.value as AnnouncementBannerStyle;
                    updateConfig((prev) => ({
                      ...prev,
                      announcementBanner: {
                        ...(prev.announcementBanner || SCHOOL_CONFIG.announcementBanner),
                        style: val
                      }
                    }));
                  }}
                  className="w-full px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                >
                  {BANNER_STYLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. MULTI-PAGE SECTION HEADINGS & SHARED COPY */}
      {showCopy && (
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              3. Multi-Page Section Headings, Subtitles &amp; Shared Copy
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Centralized copy across Home sections, Dedicated Event Gallery Page, Alumni &amp; Toppers Page, Admission Application Page, and Footer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {copyFields
              .filter((f) => matchesSearch(f.label, f.scope, sectionCopy[f.key]))
              .map((f) => (
                <div key={f.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {f.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {f.scope}
                    </span>
                  </div>
                  {f.multiline ? (
                    <textarea
                      rows={2}
                      value={sectionCopy[f.key]}
                      onChange={(e) => updateSectionCopy(f.key, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                  ) : (
                    <input
                      type="text"
                      value={sectionCopy[f.key]}
                      onChange={(e) => updateSectionCopy(f.key, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                  )}
                </div>
              ))}
          </div>
        </section>
      )}

      {/* 4. SHARED CONTACT & SOCIAL LINKS */}
      {showContact && (
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              4. Shared Contact Desk, Campus Address &amp; Social Channels
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Updates Contact Section, Global Footer, Floating Call/WhatsApp Dock, and Prospectus/Application PDFs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { key: 'phonePrimary', label: 'Primary Phone', scope: 'Contact · Footer · Call Dock' },
              { key: 'phoneAdmissions', label: 'Admissions Phone', scope: 'Contact · Footer · PDFs' },
              { key: 'emailGeneral', label: 'Primary Email', scope: 'Contact' },
              { key: 'emailAdmissions', label: 'Admissions Email', scope: 'Contact · Footer · PDFs' },
              { key: 'addressLine1', label: 'Address Line 1', scope: 'Contact · Footer · PDFs' },
              { key: 'addressLine2', label: 'Address Line 2', scope: 'Contact · Footer · PDFs' },
              { key: 'workingHours', label: 'Working Hours', scope: 'Contact · Prospectus PDF' }
            ]
              .filter((f) =>
                matchesSearch(f.label, f.scope, String(config.contact[f.key as keyof typeof config.contact] || ''))
              )
              .map((field) => (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {field.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {field.scope}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={String(config.contact[field.key as keyof typeof config.contact] || '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => ({
                        ...prev,
                        contact: { ...prev.contact, [field.key]: val }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}

            <div className="space-y-1 md:col-span-2 lg:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Google Maps Live Location Link
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  Contact Map · Live Map Links · Footer
                </span>
              </div>
              <input
                type="text"
                value={config.contact.locationShareLink}
                onChange={(e) => {
                  const val = e.target.value;
                  const parsed = parseGoogleMapsInput(val);
                  updateConfig((prev) => ({
                    ...prev,
                    contact: {
                      ...prev.contact,
                      locationShareLink: val,
                      googleMapsEmbedUrl: parsed.embedUrl
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            {[
              { key: 'whatsappNumber', label: 'WhatsApp Number (digits)', scope: 'Footer · Floating Dock' },
              { key: 'facebook', label: 'Facebook URL', scope: 'Footer · Social Hub · Floating Dock' },
              { key: 'instagram', label: 'Instagram URL', scope: 'Footer · Social Hub · Floating Dock' },
              { key: 'youtube', label: 'YouTube URL', scope: 'Footer · Social Hub · Floating Dock' }
            ]
              .filter((f) =>
                matchesSearch(f.label, f.scope, String(config.socials[f.key as keyof typeof config.socials] || ''))
              )
              .map((field) => (
                <div key={field.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {field.label}
                    </label>
                    <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                      {field.scope}
                    </span>
                  </div>
                  <input
                    type="text"
                    value={String(config.socials[field.key as keyof typeof config.socials] || '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => ({
                        ...prev,
                        socials: { ...prev.socials, [field.key]: val }
                      }));
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
                  />
                </div>
              ))}
          </div>
        </section>
      )}

      {/* 5. SEARCH ENGINE OPTIMIZATION (SEO) & OPENGRAPH METADATA */}
      {showSeo && (
        <section className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              5. Search Engine Optimization (SEO), Canonical URL &amp; OpenGraph Sharing
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Controls Google Search titles, meta descriptions, keywords, WhatsApp/Facebook preview image, and canonical URL tags across pages.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Primary Google Search Title (&lt;title&gt;)
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  {seoConfig.siteTitle.length} chars · Recommended 55–70
                </span>
              </div>
              <input
                type="text"
                value={seoConfig.siteTitle}
                onChange={(e) => updateSeoField('siteTitle', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Meta Description (Search Result Snippet)
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  {seoConfig.metaDescription.length} chars · Recommended 140–165
                </span>
              </div>
              <textarea
                rows={2}
                value={seoConfig.metaDescription}
                onChange={(e) => updateSeoField('metaDescription', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Target Search Keywords
                </label>
                <span className="text-[10px] text-blue-800 dark:text-amber-400 font-medium">
                  Google &amp; Bing Keywords Meta
                </span>
              </div>
              <input
                type="text"
                value={seoConfig.keywords}
                onChange={(e) => updateSeoField('keywords', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Canonical Base Domain URL
              </label>
              <input
                type="url"
                value={seoConfig.canonicalBase}
                onChange={(e) => updateSeoField('canonicalBase', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                Social Share Image URL (og:image)
              </label>
              <input
                type="text"
                value={seoConfig.ogImage}
                onChange={(e) => updateSeoField('ogImage', e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
