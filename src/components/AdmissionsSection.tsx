import React, { useState } from 'react';
import {
  FileText,
  Download,
  CheckCircle2,
  ClipboardCheck,
  Lock,
  ArrowRight,
  Eye,
  X,
  Sliders
} from 'lucide-react';
import { useSchoolConfig } from '../context/schoolContextCore';
import {
  generateBlankApplicationFormPdf,
  generateSchoolProspectusPdf
} from '../utils/schoolUtils';
import { DEFAULT_SCHOOL_LOGO } from '../data/schoolData';
import { AdmissionQuestionForm } from './AdmissionQuestionForm';

interface AdmissionsSectionProps {
  onApplyForAdmission?: () => void;
  onOpenAdmin?: () => void;
}

export const AdmissionsSection: React.FC<AdmissionsSectionProps> = ({
  onApplyForAdmission,
  onOpenAdmin
}) => {
  const { config } = useSchoolConfig();
  const { admissions, permissions } = config;
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [showPdfTemplatePreview, setShowPdfTemplatePreview] = useState(false);

  const template = admissions.applicationFormTemplate;

  const handleDownloadDocument = (docType: 'prospectus' | 'application') => {
    const isProspectus = docType === 'prospectus';

    // If Admin uploaded a custom PDF file for the Application Form, download that PDF directly
    if (!isProspectus && template?.customPdfDataUrl) {
      try {
        const a = document.createElement('a');
        a.href = template.customPdfDataUrl;
        a.download =
          template.customPdfFileName || 'SRT_Universal_School_Application_Form_2026_27.pdf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch {
        // Fallback below
      }
      setDownloadStatus(
        'Official Application Form (.PDF) downloaded. Ready to fill & print.'
      );
      return;
    }

    const filename = isProspectus
      ? 'SRT_Universal_School_Prospectus_2026_27.pdf'
      : 'SRT_Universal_School_Application_Form_2026_27.pdf';

    const pdfContent = isProspectus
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
          feeHighlights: admissions.feeHighlights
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
          requiredDocuments: admissions.requiredDocuments,
          feeHighlights: admissions.feeHighlights,
          template: admissions.applicationFormTemplate
        });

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
      // Fallback
    }

    setDownloadStatus(
      isProspectus
        ? 'Official School Prospectus (.PDF) downloaded.'
        : 'Printable Filling Application Form (.PDF only) downloaded.'
    );
  };

  return (
    <section
      id="admissions"
      className="scroll-mt-16 py-8 sm:py-12 lg:py-14 w-full max-w-[100vw] overflow-x-hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Section Header + Downloadable Prospectus & PDF Application Form */}
        <div className="flex flex-col gap-5">
          <div className="max-w-3xl space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wider text-blue-800 dark:text-amber-400 break-words">
              <span>
                Admissions {config.academicYear} · {config.boardAndMedium}
              </span>
              {!permissions.admissionsOpen && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800/80 text-[11px] font-bold tracking-normal">
                  <Lock className="w-3 h-3 shrink-0" />
                  Admissions Closed
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 dark:text-white tracking-tight break-words">
              {config.globalCms?.sectionCopy?.admissionsTitle || 'Transparent, Step-by-Step Admission Process'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 break-words">
              {permissions.admissionsOpen ? (
                <>
                  Applications are open for {config.classesOffered}. Download the official
                  fillable/printable <strong>Application Form (PDF Only)</strong>, preview the form
                  template, or complete the online admission registration below.
                </>
              ) : (
                <>
                  Online admission registration for {config.academicYear} ({config.classesOffered})
                  is currently closed. Eligibility criteria, required documents, and official
                  prospectus downloads remain available for reference below.
                </>
              )}
            </p>
          </div>

          {/* Action & PDF Download Buttons */}
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto shrink-0">
            {onApplyForAdmission && permissions.admissionsOpen && (
              <button
                type="button"
                onClick={onApplyForAdmission}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg bg-blue-950 hover:bg-blue-900 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
              >
                <span>
                  {config.buttonLabels?.admissionsApplyFullPage || 'Apply for Admission (Full Page)'}
                </span>
                <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
              </button>
            )}

            {permissions.allowDocumentDownloads && (
              <>
                <button
                  type="button"
                  onClick={() => handleDownloadDocument('prospectus')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    {config.buttonLabels?.admissionsDownloadProspectus || 'Download Prospectus (PDF)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadDocument('application')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>{config.buttonLabels?.admissionsDownloadForm || 'Application Form (PDF)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPdfTemplatePreview(true)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-blue-900 dark:text-amber-400 shrink-0" />
                  <span>{config.buttonLabels?.admissionsPreviewTemplate || 'View PDF Template'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {downloadStatus && (
          <div
            role="status"
            className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-sm flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{downloadStatus}</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setShowPdfTemplatePreview(true)}
                className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline hover:no-underline cursor-pointer"
              >
                Preview Filling Form Template
              </button>
              <button
                type="button"
                onClick={() => setDownloadStatus(null)}
                className="text-xs font-medium underline hover:no-underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* 4-Step Admission Timeline */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {admissions.steps.map((step) => (
            <div
              key={step.step}
              className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-blue-900 dark:text-amber-400">{step.step}</span>
                  <span className="text-slate-500 dark:text-slate-400">{step.timeline}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Classes, Eligibility & Required Documents Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/60 dark:bg-slate-950/60">
            <div className="px-6 py-4 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Classes Offered &amp; Eligibility Criteria
              </h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {admissions.eligibility.map((item) => (
                <div key={item.level} className="p-5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 dark:text-white">
                      {item.level}
                    </span>
                    <span className="text-xs text-blue-900 dark:text-amber-400 font-medium">
                      {item.medium}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {item.ageCriteria}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="w-5 h-5 text-blue-900 dark:text-amber-400" />
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Required Documents for Admission
              </h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {admissions.requiredDocuments.map((doc, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-1" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
            <div className="pt-4 border-t border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Fee &amp; Higher Secondary Info: </strong>
              {admissions.feeHighlights}
            </div>
          </div>
        </div>

        {/* Embedded Student & Parent Admission Application Form */}
        <div>
          {!permissions.admissionsOpen ? (
            <div className="p-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 space-y-2.5 text-amber-950 dark:text-amber-200">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Online Admissions Currently Closed</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed">
                {admissions.closedMessage ||
                  `Online admission registration for ${config.academicYear} is currently paused by the school administration.`}
              </p>
              <div className="pt-1 text-xs font-semibold text-amber-900 dark:text-amber-300">
                Admissions Helpline: {config.contact.phoneAdmissions} · {config.contact.emailAdmissions}
              </div>
            </div>
          ) : (
            <AdmissionQuestionForm idPrefix="inline-adm" onOpenAdmin={onOpenAdmin} />
          )}
        </div>
      </div>

      {/* Printable / Fillable PDF Application Form Template Preview Modal */}
      {showPdfTemplatePreview && template && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Printable PDF Application Form Template Preview"
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
        >
          <div className="relative max-w-4xl w-full max-h-[92dvh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
            {/* Modal Action Bar (Sticky on Mobile) */}
            <div className="sticky top-0 z-10 px-4 sm:px-6 py-3 sm:py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display font-bold text-xs sm:text-base truncate">
                  Application Form PDF Template ({config.academicYear})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                {onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPdfTemplatePreview(false);
                      onOpenAdmin();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] sm:text-xs font-semibold cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Edit PDF Template in Admin</span>
                    <span className="sm:hidden">Edit</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadDocument('application')}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] sm:text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Download (.PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfTemplatePreview(false)}
                  aria-label="Close PDF template preview"
                  className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Paper Form Layout Preview */}
            <div className="p-3 sm:p-8 flex-1 overflow-y-auto space-y-5 bg-slate-50 dark:bg-slate-950">
              <div className="p-4 sm:p-8 rounded-xl bg-white dark:bg-slate-900 border-2 border-slate-300 dark:border-slate-700 shadow-sm space-y-5 font-sans min-w-0">
                {/* Official School Header with Logo & Photo Box */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b-2 border-slate-900 dark:border-slate-700">
                  <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
                    <img
                      src={config.logo || DEFAULT_SCHOOL_LOGO}
                      alt={`${config.name} Crest`}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-contain bg-white border-2 border-amber-400/80 crisp-logo animate-logo-zoom-pulse shrink-0"
                    />
                    <div className="space-y-1 min-w-0">
                      <h3 className="font-display text-sm sm:text-xl font-bold text-slate-950 dark:text-white break-words">
                        {template.formTitle}
                      </h3>
                      <div className="text-xs font-bold text-blue-900 dark:text-amber-400 break-words">
                        {template.formSubtitle} · {config.academicYear}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 break-words">
                        UDISE Code: {config.udiseCode || '33101601003'} · Est. {config.establishedYear || '1999'} · {config.boardAndMedium}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 break-words">
                        {config.contact.addressLine1}, {config.contact.addressLine2} · Ph: {config.contact.phoneAdmissions}
                      </div>
                    </div>
                  </div>
                  <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg border-2 border-dashed border-slate-400 dark:border-slate-600 flex items-center justify-center text-center p-2 text-[10px] font-semibold text-slate-500 shrink-0">
                    Affix Student Passport Size Photo Here
                  </div>
                </div>

                {/* Instructions */}
                {template.instructions && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-slate-800/80 border border-amber-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 break-words">
                    <strong>Instructions:</strong> {template.instructions}
                  </div>
                )}

                {/* Fillable Lines */}
                <div className="space-y-3">
                  {template.fields.map((field) => (
                    <div
                      key={field.id}
                      className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 min-w-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white break-words">
                          {field.label}
                        </span>
                        <span className="text-[10px] font-semibold text-blue-800 dark:text-amber-400">
                          {field.section}
                        </span>
                      </div>
                      <div className="font-mono text-xs text-slate-600 dark:text-slate-400 pt-1 break-all overflow-x-auto">
                        {field.placeholder}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Required Documents Checklist */}
                <div className="p-3.5 sm:p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    Required Documents Checklist (Tick Attached Copies):
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300">
                    {admissions.requiredDocuments.map((doc, idx) => (
                      <div key={idx} className="flex items-start gap-2 min-w-0">
                        <span className="font-mono font-bold shrink-0">[  ]</span>
                        <span className="break-words">{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Declaration & Office Use */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4 text-xs text-slate-700 dark:text-slate-300">
                  <p className="break-words">
                    <strong>Declaration:</strong> {template.declarationText}
                  </p>
                  <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-4 font-semibold break-words">
                    <span>Date: ____ / ____ / 2026</span>
                    <span>Place: ______________________</span>
                    <span>Signature of Parent / Guardian: ______________________</span>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[11px] break-words">
                    {template.officeUseText}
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
