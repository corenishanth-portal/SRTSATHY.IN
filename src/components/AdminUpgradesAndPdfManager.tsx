import React, { useState } from 'react';
import {
  Sparkles,
  Upload,
  Trash2,
  Plus,
  FileText,
  Download,
  CheckCircle2,
  Eye,
  EyeOff,
  Building2,
  RotateCcw
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  SCHOOL_CONFIG,
  DEFAULT_SCHOOL_LOGO,
  AD_DESTINATION_OPTIONS,
  type AdvertisementDestination,
  type AdvertisementItem,
  type ApplicationFormTemplateField
} from '../data/schoolData';
import {
  removeAdvertisementItem,
  generateBlankApplicationFormPdf,
  generateSchoolProspectusPdf
} from '../utils/schoolUtils';
import { SafeImage } from './SafeImage';
import { EditableSectionCard } from './EditableSectionCard';
import { uploadImageToSupabase, deleteImageFromSupabase } from '../lib/supabase';
import { processAndUploadImageToSupabase } from '../utils/imagePipeline';
import { useImageCropper } from '../context/imageCropperCore';

interface AdminUpgradesAndPdfManagerProps {
  onToast: (msg: string) => void;
}

export const AdminUpgradesAndPdfManager: React.FC<AdminUpgradesAndPdfManagerProps> = ({
  onToast
}) => {
  const { config, updateConfig } = useSchoolConfig();
  const { requestCroppedImage } = useImageCropper();

  // Sub-panel tabs inside the Upgrade & PDF Template Manager
  const [subTab, setSubTab] = useState<'ads' | 'pdf-template' | 'school-overview'>('ads');

  // New Advertisement Form State
  const [adBadge, setAdBadge] = useState('Admissions Open 2026–2027');
  const [adTitle, setAdTitle] = useState('');
  const [adSubtitle, setAdSubtitle] = useState('Nursery / Pre-KG to Class 12 · English Medium');
  const [adDescription, setAdDescription] = useState('');
  const [adHighlight, setAdHighlight] = useState('UDISE: 33101601003 · Call +91 94433 23000');
  const [adCtaText, setAdCtaText] = useState('Apply for Admission Online');
  const [adCtaTarget, setAdCtaTarget] =
    useState<AdvertisementItem['ctaTarget']>('apply-admission');
  const [adImageUrl, setAdImageUrl] = useState(
    '/assets/images/hero_campus_main_1794568487684.jpg'
  );

  // New PDF Application Form Field State
  const [newFieldSection, setNewFieldSection] =
    useState<ApplicationFormTemplateField['section']>('Student Information');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldPlaceholder, setNewFieldPlaceholder] = useState(
    '____________________________________________________________________'
  );

  const handleImageFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onLoaded: (publicUrl: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const croppedFile = await requestCroppedImage(file, 'ad', onToast);
    if (!croppedFile) {
      e.target.value = '';
      return;
    }
    onToast('Optimizing cropped ad image to WebP & saving...');
    try {
      const result = await processAndUploadImageToSupabase(croppedFile, 'ads');
      onLoaded(result.publicUrl);
      onToast(
        `Ad image cropped, optimized (${result.optimizedSizeKb} KB WebP) & published.`
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Advertisement image upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCustomPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onToast('Uploading custom PDF to Supabase Storage...');
    try {
      const publicUrl = await uploadImageToSupabase(file, 'general');
      updateConfig((prev) => ({
        ...prev,
        admissions: {
          ...prev.admissions,
          applicationFormTemplate: {
            ...prev.admissions.applicationFormTemplate,
            customPdfDataUrl: publicUrl,
            customPdfFileName: file.name.endsWith('.pdf') ? file.name : `${file.name}.pdf`
          }
        }
      }));
      onToast(`Custom PDF Application Form (${file.name}) uploaded to Supabase Storage.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Custom PDF upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddAdvertisement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adTitle.trim()) return;
    const newAd: AdvertisementItem = {
      id: `ad-${Date.now()}`,
      badgeText: adBadge.trim() || 'Featured Announcement',
      title: adTitle.trim(),
      subtitle: adSubtitle.trim() || config.boardAndMedium,
      description:
        adDescription.trim() ||
        `${config.officialRegisteredName || config.name} – ${config.classesOffered}.`,
      image: adImageUrl.trim() || DEFAULT_SCHOOL_LOGO,
      highlightText: adHighlight.trim() || `Call ${config.contact.phonePrimary}`,
      ctaText: adCtaText.trim() || 'Apply for Admission',
      ctaTarget: adCtaTarget,
      active: true
    };
    updateConfig((prev) => ({
      ...prev,
      advertisements: [newAd, ...(prev.advertisements || [])]
    }));
    setAdTitle('');
    setAdDescription('');
    onToast('New rotating advertisement added and published.');
  };

  const handleRemoveAdvertisement = (id: string) => {
    const targetAd = (config.advertisements || []).find((a) => a.id === id);
    if (targetAd?.image) {
      void deleteImageFromSupabase(targetAd.image);
    }
    updateConfig((prev) => ({
      ...prev,
      advertisements: removeAdvertisementItem(prev.advertisements || [], id)
    }));
    onToast('Advertisement and its image deleted from Supabase.');
  };

  const handleToggleAdActive = (id: string) => {
    updateConfig((prev) => ({
      ...prev,
      advertisements: (prev.advertisements || []).map((ad) =>
        ad.id === id ? { ...ad, active: !ad.active } : ad
      )
    }));
    onToast('Advertisement rotation status updated.');
  };

  const handleAddPdfTemplateField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldLabel.trim()) return;
    const nextField: ApplicationFormTemplateField = {
      id: `fld-${Date.now()}`,
      section: newFieldSection,
      label: newFieldLabel.trim(),
      placeholder:
        newFieldPlaceholder.trim() ||
        '____________________________________________________________________'
    };
    updateConfig((prev) => ({
      ...prev,
      admissions: {
        ...prev.admissions,
        applicationFormTemplate: {
          ...prev.admissions.applicationFormTemplate,
          fields: [...(prev.admissions.applicationFormTemplate?.fields || []), nextField]
        }
      }
    }));
    setNewFieldLabel('');
    onToast('New fillable field added to Application Form PDF Template.');
  };

  const handleDownloadTestPdf = (type: 'application' | 'prospectus') => {
    const template = config.admissions.applicationFormTemplate;
    if (type === 'application' && template?.customPdfDataUrl) {
      const a = document.createElement('a');
      a.href = template.customPdfDataUrl;
      a.download =
        template.customPdfFileName || 'SRT_Universal_School_Application_Form_2026_27.pdf';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      onToast('Downloaded uploaded Custom Application Form (.PDF).');
      return;
    }

    const pdfContent =
      type === 'prospectus'
        ? generateSchoolProspectusPdf({
            schoolName: config.name,
            officialRegisteredName: config.officialRegisteredName,
            academicYear: config.academicYear,
            udiseCode: config.udiseCode,
            establishedYear: config.establishedYear,
            schoolType: config.schoolType,
            studentTeacherRatio: config.studentTeacherRatio,
            boardAndMedium: config.boardAndMedium,
            classesOffered: config.classesOffered,
            address: `${config.contact.addressLine1}, ${config.contact.addressLine2}`,
            phone: config.contact.phoneAdmissions,
            email: config.contact.emailAdmissions,
            workingHours: config.contact.workingHours,
            correspondentName: config.correspondent.name,
            feeHighlights: config.admissions.feeHighlights
          })
        : generateBlankApplicationFormPdf({
            schoolName: config.name,
            officialRegisteredName: config.officialRegisteredName,
            academicYear: config.academicYear,
            udiseCode: config.udiseCode,
            boardAndMedium: config.boardAndMedium,
            classesOffered: config.classesOffered,
            address: `${config.contact.addressLine1}, ${config.contact.addressLine2}`,
            phone: config.contact.phoneAdmissions,
            email: config.contact.emailAdmissions,
            correspondentName: config.correspondent.name,
            requiredDocuments: config.admissions.requiredDocuments,
            feeHighlights: config.admissions.feeHighlights,
            template: config.admissions.applicationFormTemplate
          });

    const filename =
      type === 'prospectus'
        ? 'SRT_Universal_School_Prospectus_2026_27.pdf'
        : 'SRT_Universal_School_Application_Form_2026_27.pdf';

    try {
      const blob = new Blob([pdfContent], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      // ignore
    }

    onToast(
      type === 'prospectus'
        ? 'Official Prospectus (.PDF) downloaded.'
        : 'Printable Filling Application Form (.PDF) downloaded.'
    );
  };

  const template =
    config.admissions.applicationFormTemplate ||
    SCHOOL_CONFIG.admissions.applicationFormTemplate;
  const advertisements = config.advertisements || [];

  return (
    <section
      aria-label="Advertisements, PDF Form Template & School Full Details Manager"
      className="p-3 sm:p-7 rounded-2xl bg-white dark:bg-slate-900 border-2 border-amber-500/35 shadow-xs space-y-6 min-w-0 w-full max-w-full"
    >
      {/* Top Header & Sub-Tab Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-900 dark:text-amber-400">
            <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="break-words">Rotating Ad Pop-Ups, PDF Application Form Template &amp; Full School Profile</span>
          </div>
          <h2 className="font-display text-base sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5 break-words">
            Advertisement Upload/Remove, PDF Form Template Editor &amp; Official Details
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('ads')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'ads'
                ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>1. Rotating Pop-Up Ads ({advertisements.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('pdf-template')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'pdf-template'
                ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0" />
            <span>2. Application Form PDF Template</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('school-overview')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              subTab === 'school-overview'
                ? 'bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 shrink-0" />
            <span>3. Official School Overview &amp; UDISE Details</span>
          </button>
        </div>
      </div>

      {/* ====================================================================
          SUB-TAB 1: ROTATING POP-UP ADVERTISEMENTS (UPLOAD, EDIT & REMOVE)
      ==================================================================== */}
      <EditableSectionCard
        title="Advertisements, PDF Template & Official School Profile"
        subtitle="Click Edit to upload ads to Supabase Storage, customize the PDF form, or edit UDISE & profile details"
        onSaved={onToast}
      >
      {subTab === 'ads' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Rotating Pop-Up Advertisement on Website Open
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Each time a visitor opens or refreshes the webpage, a different active advertisement from the list below pops up automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateConfig((prev) => ({
                  ...prev,
                  permissions: {
                    ...prev.permissions,
                    showAdPopup: !prev.permissions.showAdPopup
                  }
                }));
                onToast('Pop-up advertisement visibility updated.');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                config.permissions.showAdPopup
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {config.permissions.showAdPopup
                ? 'Pop-Up Ads: ENABLED'
                : 'Pop-Up Ads: DISABLED'}
            </button>
          </div>

          {/* Upload / Add New Advertisement Form */}
          <form
            onSubmit={handleAddAdvertisement}
            className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  Upload &amp; Add New Rotating Advertisement
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Recommended size: 1200 × 800 px (3:2 Banner) · JPG, PNG, WebP
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-950 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Ad Banner Image</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFileUpload(e, (url) => setAdImageUrl(url))}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Advertisement Headline Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Admissions Open 2026–27 (Pre-KG to Class 12)"
                  value={adTitle}
                  onChange={(e) => setAdTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Badge Label</label>
                <input
                  type="text"
                  placeholder="e.g. Special Announcement"
                  value={adBadge}
                  onChange={(e) => setAdBadge(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Subtitle / Stream</label>
                <input
                  type="text"
                  placeholder="e.g. Day & Residential Boarding · Sathyamangalam"
                  value={adSubtitle}
                  onChange={(e) => setAdSubtitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Highlight Footer Text</label>
                <input
                  type="text"
                  placeholder="e.g. Call +91 94433 23000 · SRT Gardens"
                  value={adHighlight}
                  onChange={(e) => setAdHighlight(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Action Button Label</label>
                <input
                  type="text"
                  value={adCtaText}
                  onChange={(e) => setAdCtaText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold mb-1">Button Destination</label>
                <select
                  value={adCtaTarget}
                  onChange={(e) =>
                    setAdCtaTarget(e.target.value as AdvertisementDestination)
                  }
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                >
                  {AD_DESTINATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold mb-1">
                  Image URL (or upload file above)
                </label>
                <input
                  type="text"
                  value={
                    adImageUrl?.startsWith('data:')
                      ? '[Stored in school_config database]'
                      : adImageUrl
                  }
                  onChange={(e) => {
                    if (e.target.value === '[Stored in school_config database]') return;
                    setAdImageUrl(e.target.value);
                  }}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-semibold mb-1">
                  Advertisement Description
                </label>
                <input
                  type="text"
                  placeholder="Enter key details about this offer or campus announcement..."
                  value={adDescription}
                  onChange={(e) => setAdDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Ad</span>
                </button>
              </div>
            </div>
          </form>

          {/* List of Existing Rotating Advertisements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {advertisements.map((ad, idx) => (
              <div
                key={ad.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-24 h-24 rounded-xl overflow-hidden bg-slate-900 shrink-0 border border-slate-300 dark:border-slate-700">
                    <SafeImage
                      src={ad.image}
                      alt={ad.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                        Ad #{idx + 1} · {ad.badgeText}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAdActive(ad.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            ad.active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {ad.active ? (
                            <>
                              <Eye className="w-3 h-3" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" />
                              <span>Paused</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveAdvertisement(ad.id)}
                          aria-label={`Remove advertisement ${ad.title}`}
                          className="p-1.5 rounded bg-red-100 dark:bg-red-950/70 text-red-600 dark:text-red-400 hover:bg-red-600 hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={ad.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateConfig((prev) => {
                          const next = [...(prev.advertisements || [])];
                          next[idx] = { ...next[idx], title: val };
                          return { ...prev, advertisements: next };
                        });
                      }}
                      className="w-full px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                    />

                    <textarea
                      rows={2}
                      value={ad.description}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateConfig((prev) => {
                          const next = [...(prev.advertisements || [])];
                          next[idx] = { ...next[idx], description: val };
                          return { ...prev, advertisements: next };
                        });
                      }}
                      className="w-full px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 text-xs font-semibold cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>Change Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          handleImageFileUpload(e, (dataUrl) => {
                            updateConfig((prev) => {
                              const next = [...(prev.advertisements || [])];
                              next[idx] = { ...next[idx], image: dataUrl };
                              return { ...prev, advertisements: next };
                            });
                          })
                        }
                      />
                    </label>
                    <input
                      type="text"
                      value={ad.highlightText}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateConfig((prev) => {
                          const next = [...(prev.advertisements || [])];
                          next[idx] = { ...next[idx], highlightText: val };
                          return { ...prev, advertisements: next };
                        });
                      }}
                      placeholder="Highlight text"
                      className="flex-1 px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={ad.ctaText}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateConfig((prev) => {
                          const next = [...(prev.advertisements || [])];
                          next[idx] = { ...next[idx], ctaText: val };
                          return { ...prev, advertisements: next };
                        });
                      }}
                      placeholder="Action Button Label"
                      className="w-full px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                    />
                    <select
                      value={ad.ctaTarget}
                      onChange={(e) => {
                        const val = e.target.value as AdvertisementDestination;
                        updateConfig((prev) => {
                          const next = [...(prev.advertisements || [])];
                          next[idx] = { ...next[idx], ctaTarget: val };
                          return { ...prev, advertisements: next };
                        });
                      }}
                      className="w-full px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
                    >
                      {AD_DESTINATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 2: APPLICATION FORM PDF TEMPLATE EDITOR & CUSTOM PDF UPLOAD
      ==================================================================== */}
      {subTab === 'pdf-template' && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Fillable / Printable Application Form (.PDF Only) Template Controls
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                When visitors click &quot;Application Form (PDF)&quot; in the Admissions section, they download a real PDF file generated from the template below (or your custom uploaded PDF).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleDownloadTestPdf('application')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Test Download Application Form (.PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadTestPdf('prospectus')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-950 text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Test Download Prospectus (.PDF)</span>
              </button>
            </div>
          </div>

          {/* Optional Custom PDF Upload Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Option A: Upload Your Own Pre-Made PDF Application Form File (Optional)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {template.customPdfFileName ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    Active Custom PDF: {template.customPdfFileName}
                  </span>
                ) : (
                  'Currently using the dynamic editable PDF Application Form Template below.'
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-amber-400" />
                <span>Upload Custom .PDF File</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={handleCustomPdfUpload}
                />
              </label>
              {template.customPdfDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateConfig((prev) => ({
                      ...prev,
                      admissions: {
                        ...prev.admissions,
                        applicationFormTemplate: {
                          ...prev.admissions.applicationFormTemplate,
                          customPdfDataUrl: undefined,
                          customPdfFileName: undefined
                        }
                      }
                    }));
                    onToast('Switched back to Dynamic Editable PDF Application Form Template.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Use Dynamic PDF Template</span>
                </button>
              )}
            </div>
          </div>

          {/* Dynamic PDF Template Header, Instructions, Declaration & Office Use */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                PDF Form Header Title
              </label>
              <input
                type="text"
                value={template.formTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    admissions: {
                      ...prev.admissions,
                      applicationFormTemplate: {
                        ...prev.admissions.applicationFormTemplate,
                        formTitle: val
                      }
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                PDF Form Subtitle
              </label>
              <input
                type="text"
                value={template.formSubtitle}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    admissions: {
                      ...prev.admissions,
                      applicationFormTemplate: {
                        ...prev.admissions.applicationFormTemplate,
                        formSubtitle: val
                      }
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Applicant Instructions on PDF Form
              </label>
              <textarea
                rows={2}
                value={template.instructions}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    admissions: {
                      ...prev.admissions,
                      applicationFormTemplate: {
                        ...prev.admissions.applicationFormTemplate,
                        instructions: val
                      }
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Parent &amp; Student Declaration Text on PDF Form
              </label>
              <textarea
                rows={2}
                value={template.declarationText}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    admissions: {
                      ...prev.admissions,
                      applicationFormTemplate: {
                        ...prev.admissions.applicationFormTemplate,
                        declarationText: val
                      }
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
          </div>

          {/* Add New Question / Filling Line to PDF Form Template */}
          <form
            onSubmit={handleAddPdfTemplateField}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold mb-1">Section</label>
              <select
                value={newFieldSection}
                onChange={(e) =>
                  setNewFieldSection(
                    e.target.value as ApplicationFormTemplateField['section']
                  )
                }
                className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
              >
                <option value="Student Information">Student Information</option>
                <option value="Academic & Residential Details">Academic &amp; Residential Details</option>
                <option value="Parent & Guardian Details">Parent &amp; Guardian Details</option>
              </select>
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold mb-1">
                New PDF Question / Field Label *
              </label>
              <input
                type="text"
                placeholder="e.g. 13. Bus Boarding Point / Hostel Room Preference"
                value={newFieldLabel}
                onChange={(e) => setNewFieldLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold mb-1">
                Filling Blank Line / Checkboxes
              </label>
              <input
                type="text"
                value={newFieldPlaceholder}
                onChange={(e) => setNewFieldPlaceholder(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Field</span>
              </button>
            </div>
          </form>

          {/* Editable List of PDF Template Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(template.fields || []).map((field, idx) => (
              <div
                key={field.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateConfig((prev) => {
                        const nextFields = [
                          ...(prev.admissions.applicationFormTemplate?.fields || [])
                        ];
                        nextFields[idx] = { ...nextFields[idx], label: val };
                        return {
                          ...prev,
                          admissions: {
                            ...prev.admissions,
                            applicationFormTemplate: {
                              ...prev.admissions.applicationFormTemplate,
                              fields: nextFields
                            }
                          }
                        };
                      });
                    }}
                    className="flex-1 px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateConfig((prev) => ({
                        ...prev,
                        admissions: {
                          ...prev.admissions,
                          applicationFormTemplate: {
                            ...prev.admissions.applicationFormTemplate,
                            fields: (
                              prev.admissions.applicationFormTemplate?.fields || []
                            ).filter((f) => f.id !== field.id)
                          }
                        }
                      }));
                      onToast('Field removed from PDF Application Form Template.');
                    }}
                    aria-label={`Remove ${field.label}`}
                    className="p-1.5 rounded bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={field.placeholder}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateConfig((prev) => {
                      const nextFields = [
                        ...(prev.admissions.applicationFormTemplate?.fields || [])
                      ];
                      nextFields[idx] = { ...nextFields[idx], placeholder: val };
                      return {
                        ...prev,
                        admissions: {
                          ...prev.admissions,
                          applicationFormTemplate: {
                            ...prev.admissions.applicationFormTemplate,
                            fields: nextFields
                          }
                        }
                      };
                    });
                  }}
                  className="w-full px-2.5 py-1 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          SUB-TAB 3: OFFICIAL SCHOOL FULL DETAILS (SATHYAMANGALAM, UDISE 33101601003, EST 1999)
      ==================================================================== */}
      {subTab === 'school-overview' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/80 text-xs sm:text-sm text-emerald-950 dark:text-emerald-200 flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              All official details for <strong>SRT Universal School (SRT Universal Matriculation Higher Secondary School)</strong>—Established 1999, UDISE Code 33101601003, Sathyamangalam, Erode District, +91 94433 23000—are pre-loaded and can be edited below.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Official Registered School Name
              </label>
              <input
                type="text"
                value={config.officialRegisteredName || ''}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    officialRegisteredName: e.target.value
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Established Year (Golden Jubilee of SRT Transport)
              </label>
              <input
                type="text"
                value={config.establishedYear || ''}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    establishedYear: e.target.value
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">UDISE Code</label>
              <input
                type="text"
                value={config.udiseCode || ''}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    udiseCode: e.target.value
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">School Type</label>
              <input
                type="text"
                value={config.schoolType || ''}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    schoolType: e.target.value
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Student–Teacher Ratio (UDISE Records)
              </label>
              <input
                type="text"
                value={config.studentTeacherRatio || ''}
                onChange={(e) =>
                  updateConfig((prev) => ({
                    ...prev,
                    studentTeacherRatio: e.target.value
                  }))
                }
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Primary Office &amp; WhatsApp Phone
              </label>
              <input
                type="text"
                value={config.contact.phonePrimary}
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig((prev) => ({
                    ...prev,
                    contact: {
                      ...prev.contact,
                      phonePrimary: val,
                      phoneAdmissions: val
                    }
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Annual Fee Structure &amp; Class 11–12 Subject Groups Note
            </label>
            <textarea
              rows={2}
              value={config.admissions.feeHighlights}
              onChange={(e) => {
                const val = e.target.value;
                updateConfig((prev) => ({
                  ...prev,
                  admissions: {
                    ...prev.admissions,
                    feeHighlights: val
                  }
                }));
              }}
              className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs"
            />
          </div>
        </div>
      )}
      </EditableSectionCard>
    </section>
  );
};
